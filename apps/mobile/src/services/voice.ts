import { useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import {
  AudioPlayer,
  RecordingPresets,
  createAudioPlayer,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import type { SupportedLanguage, VoiceOption } from '@kac/shared';

/** A finished recording, ready to send to the API. */
export interface Recording {
  base64: string;
  mimeType: string;
}

/** Shortest hold that counts as speech, so a tap does not send silence. */
const MIN_RECORDING_MS = 500;

async function fileToBase64(uri: string): Promise<{ base64: string; mimeType: string }> {
  const blob = await (await fetch(uri)).blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const [, meta = '', base64 = ''] = /^data:([^,]*),(.*)$/s.exec(dataUrl) ?? [];
  const type = meta.split(';')[0];
  const mimeType = type.startsWith('audio/')
    ? type
    : Platform.OS === 'web'
      ? 'audio/webm'
      : 'audio/m4a';
  return { base64, mimeType };
}

/** Hold-to-talk recording: start on press in, stop on press out. */
export function useHoldToTalk() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const startedAt = useRef(0);
  /** True from press-in until press-out, so a quick release during start-up stops it. */
  const held = useRef(false);

  /** False when the microphone is not allowed or not available. */
  const start = async (): Promise<boolean> => {
    held.current = true;
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) return false;
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      if (!held.current) return true; // released already; stop() returns nothing
      recorder.record();
      startedAt.current = Date.now();
      setRecording(true);
      return true;
    } catch (err) {
      console.warn('[voice] Could not start recording:', err);
      return false;
    }
  };

  /** Null when the hold was too short or recording failed. */
  const stop = async (): Promise<Recording | null> => {
    const wasRecording = held.current && startedAt.current > 0;
    held.current = false;
    if (!wasRecording) return null;
    const began = startedAt.current;
    startedAt.current = 0;
    setRecording(false);
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (Date.now() - began < MIN_RECORDING_MS || !recorder.uri) return null;
      return await fileToBase64(recorder.uri);
    } catch (err) {
      console.warn('[voice] Could not finish recording:', err);
      return null;
    }
  };

  return { recording, start, stop, isHeld: () => held.current };
}

let player: AudioPlayer | null = null;

/** Stops whatever the companion is saying. */
export function stopSpeaking() {
  Speech.stop();
  if (player) {
    player.remove();
    player = null;
  }
}

/** Speaks with the phone's own voice, shaped by the chosen voice's pitch and rate. */
export function speakOnDevice(
  text: string,
  voice: VoiceOption,
  language: SupportedLanguage,
  onDone?: () => void,
) {
  stopSpeaking();
  Speech.speak(text, {
    // Few phones have a Sorani voice; the system picks its closest one.
    language: language === 'ckb' ? 'ckb' : 'en-US',
    pitch: voice.pitch,
    rate: voice.rate,
    onDone,
    onStopped: onDone,
    onError: () => onDone?.(),
  });
}

/** Plays audio returned by the API's speech provider. */
export function playAudio(base64: string, mimeType: string, onDone?: () => void) {
  stopSpeaking();
  const p = createAudioPlayer({ uri: `data:${mimeType};base64,${base64}` });
  player = p;
  const sub = p.addListener('playbackStatusUpdate', (status) => {
    if (status.didJustFinish) {
      sub.remove();
      if (player === p) {
        p.remove();
        player = null;
      }
      onDone?.();
    }
  });
  p.play();
}
