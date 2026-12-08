import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { SupportedLanguage } from '@kac/shared';
import { BASE_URL, deviceTimeZone } from './api';
import { weatherLocation } from './location';

export type LiveVoiceState = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error';

function resolveLiveWsUrl(
  token: string,
  language: SupportedLanguage,
  conversationId?: string | null,
): string {
  const convParam = conversationId ? `&conversationId=${encodeURIComponent(conversationId)}` : '';
  const timeZone = deviceTimeZone();
  const tzParam = timeZone ? `&tz=${encodeURIComponent(timeZone)}` : '';
  const location = weatherLocation();
  const locParam = location ? `&loc=${encodeURIComponent(location)}` : '';
  const path = `/api/voice/live?token=${encodeURIComponent(token)}&language=${encodeURIComponent(language)}${convParam}${tzParam}${locParam}`;
  if (BASE_URL) {
    return BASE_URL.replace(/^http/i, 'ws') + path;
  }
  if (typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}${path}`;
  }
  return `ws://localhost:3000${path}`;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const bytes = new Uint8Array(float32.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const out = new Float32Array(Math.floor(bytes.byteLength / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

export function useLiveVoice({
  token,
  language,
  conversationId,
  onTurnSaved,
}: {
  token: string | null;
  language: SupportedLanguage;
  conversationId?: string | null;
  onTurnSaved?: (conversationId?: string, planUpdated?: boolean) => void;
}) {
  const [state, setState] = useState<LiveVoiceState>('idle');
  const [userTranscript, setUserTranscript] = useState('');
  const [assistantTranscript, setAssistantTranscript] = useState('');
  const onTurnSavedRef = useRef(onTurnSaved);
  onTurnSavedRef.current = onTurnSaved;

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const analyserDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const inputLevelRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const readyRef = useRef(false);

  const clearPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
  }, []);

  const stop = useCallback(() => {
    readyRef.current = false;
    clearPlayback();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => undefined);
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => undefined);
      outputCtxRef.current = null;
    }
    analyserRef.current = null;
    analyserDataRef.current = null;
    inputLevelRef.current = 0;
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    setState('idle');
  }, [clearPlayback]);

  useEffect(() => stop, [stop]);

  const start = useCallback(async (): Promise<boolean> => {
    if (
      Platform.OS !== 'web' ||
      typeof window === 'undefined' ||
      !token ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      return false;
    }

    stop();
    setUserTranscript('');
    setAssistantTranscript('');
    setState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const analyser = outputCtx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.65;
      analyser.connect(outputCtx.destination);
      analyserRef.current = analyser;
      analyserDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      source.connect(processor);
      processor.connect(inputCtx.destination);

      const ws = new WebSocket(resolveLiveWsUrl(token, language, conversationId));
      wsRef.current = ws;

      processor.onaudioprocess = (e) => {
        const samples = e.inputBuffer.getChannelData(0);
        let sum = 0;
        for (let i = 0; i < samples.length; i += 8) {
          sum += samples[i] * samples[i];
        }
        const rms = Math.sqrt(sum / Math.max(1, samples.length / 8));
        inputLevelRef.current = Math.min(1, rms * 5.5);
        if (!readyRef.current || ws.readyState !== WebSocket.OPEN) return;
        const base64 = float32ToPcm16Base64(samples);
        ws.send(JSON.stringify({ audio: base64 }));
      };

      const turnFinishedRef = { current: false };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            text?: string;
            audio?: string;
            conversationId?: string;
            planUpdated?: boolean;
          };
          if (msg.type === 'ready') {
            readyRef.current = true;
            setState('listening');
          } else if (msg.type === 'inputTranscript' && msg.text) {
            setUserTranscript((prev) => (prev ? `${prev} ${msg.text}` : msg.text ?? ''));
          } else if (msg.type === 'outputTranscript' && msg.text) {
            if (turnFinishedRef.current) {
              turnFinishedRef.current = false;
              setAssistantTranscript(msg.text ?? '');
            } else {
              setAssistantTranscript((prev) => (prev ? `${prev}${msg.text}` : msg.text ?? ''));
            }
          } else if (msg.type === 'audio' && msg.audio && outputCtxRef.current) {
            setState('speaking');
            const samples = pcm16Base64ToFloat32(msg.audio);
            const buf = outputCtxRef.current.createBuffer(1, samples.length, 24000);
            buf.getChannelData(0).set(samples);
            const node = outputCtxRef.current.createBufferSource();
            node.buffer = buf;
            if (analyserRef.current) {
              node.connect(analyserRef.current);
            } else {
              node.connect(outputCtxRef.current.destination);
            }
            const startAt = Math.max(
              outputCtxRef.current.currentTime,
              nextStartTimeRef.current,
            );
            node.start(startAt);
            nextStartTimeRef.current = startAt + buf.duration;
            activeSourcesRef.current.add(node);
            node.onended = () => {
              activeSourcesRef.current.delete(node);
              if (activeSourcesRef.current.size === 0 && readyRef.current) {
                setState('listening');
              }
            };
          } else if (msg.type === 'interrupted') {
            clearPlayback();
            turnFinishedRef.current = true;
            if (readyRef.current) setState('listening');
          } else if (msg.type === 'turnComplete') {
            turnFinishedRef.current = true;
            setUserTranscript('');
          } else if (msg.type === 'turnSaved') {
            onTurnSavedRef.current?.(msg.conversationId, msg.planUpdated);
          } else if (msg.type === 'error') {
            setState('error');
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        setState('error');
      };
      ws.onclose = () => {
        readyRef.current = false;
        setState((s) => (s === 'error' ? 'error' : 'idle'));
      };
      return true;
    } catch {
      stop();
      setState('error');
      return false;
    }
  }, [clearPlayback, conversationId, language, stop, token]);

  const getVoiceLevel = useCallback((): number => {
    if (state === 'speaking' && analyserRef.current && analyserDataRef.current) {
      analyserRef.current.getByteTimeDomainData(analyserDataRef.current);
      let sum = 0;
      const arr = analyserDataRef.current;
      for (let i = 0; i < arr.length; i++) {
        const centered = (arr[i] - 128) / 128;
        sum += centered * centered;
      }
      return Math.min(1, Math.sqrt(sum / arr.length) * 4.5);
    }
    if (state === 'listening') {
      return inputLevelRef.current;
    }
    return 0;
  }, [state]);

  return useMemo(
    () => ({
      active: state !== 'idle',
      state,
      userTranscript,
      assistantTranscript,
      getVoiceLevel,
      start,
      stop,
    }),
    [assistantTranscript, getVoiceLevel, start, state, stop, userTranscript],
  );
}
