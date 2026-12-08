import type { Server } from 'node:http';
import { LiveServerMessage, Modality } from '@google/genai';
import jwt from 'jsonwebtoken';
import { WebSocket, WebSocketServer } from 'ws';
import { COMPANION, SupportedLanguage } from '@kac/shared';
import { config } from '../../config.js';
import { repo } from '../../db/index.js';
import type { AuthPayload } from '../../middleware/auth.js';
import { getGeminiV1BetaClient } from '../ai/geminiClient.js';
import { buildCharacterSystemPrompt } from '../ai/promptBuilder.js';

const GEMINI_LIVE_VOICES: Record<string, string> = {
  warm: 'Kore',
  bright: 'Zephyr',
  deep: 'Charon',
};

/**
 * Bridges WebSocket audio at `/api/voice/live` to Gemini Live (`gemini-4-live`).
 * Client streams 16kHz PCM (`audio/pcm;rate=16000`); server streams 24kHz PCM + transcripts.
 */
export function attachLiveVoiceServer(server: Server): void {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    if (url.pathname !== '/api/voice/live') return;

    wss.handleUpgrade(req, socket, head, (ws) => {
      void handleLiveClient(ws, url);
    });
  });
}

async function handleLiveClient(clientWs: WebSocket, url: URL): Promise<void> {
  const token = url.searchParams.get('token') ?? '';
  const langParam = url.searchParams.get('language');
  const language: SupportedLanguage = langParam === 'en' ? 'en' : 'ckb';

  let auth: AuthPayload;
  try {
    auth = jwt.verify(token, config.jwtSecret) as AuthPayload;
  } catch {
    clientWs.send(JSON.stringify({ type: 'error', error: 'Authentication required' }));
    clientWs.close(1008, 'Unauthorized');
    return;
  }

  if (config.voice.provider !== 'gemini' || !config.voice.apiKey) {
    clientWs.send(JSON.stringify({ type: 'error', error: 'Gemini Live voice is not configured' }));
    clientWs.close(1011, 'Voice unavailable');
    return;
  }

  const user = await repo().getUser(auth.userId);
  if (!user) {
    clientWs.close(1008, 'User not found');
    return;
  }

  const [memories, profile] = await Promise.all([
    repo().listMemories(user.id, COMPANION.id),
    repo().getProfileSummary(user.id),
  ]);

  const systemInstruction = buildCharacterSystemPrompt({
    character: COMPANION,
    user,
    memories: memories.slice(0, 12),
    language,
    profileSummary: profile?.summary,
  });

  const voiceName = GEMINI_LIVE_VOICES[user.voiceId ?? 'warm'] ?? 'Kore';
  let closed = false;
  let session: Awaited<ReturnType<ReturnType<typeof getGeminiV1BetaClient>['live']['connect']>> | null =
    null;

  try {
    const liveAi = getGeminiV1BetaClient();
    session = await liveAi.live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        },
        systemInstruction,
      },
      callbacks: {
        onopen: () => {
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'ready' }));
          }
        },
        onmessage: (message: LiveServerMessage) => {
          if (closed || clientWs.readyState !== WebSocket.OPEN) return;
          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            clientWs.send(
              JSON.stringify({ type: 'inputTranscript', text: content.inputTranscription.text }),
            );
          }
          if (content?.outputTranscription?.text) {
            clientWs.send(
              JSON.stringify({ type: 'outputTranscript', text: content.outputTranscription.text }),
            );
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              clientWs.send(JSON.stringify({ type: 'audio', audio: part.inlineData.data }));
            }
          }
          if (content?.interrupted) {
            clientWs.send(JSON.stringify({ type: 'interrupted' }));
          }
          if (content?.turnComplete) {
            clientWs.send(JSON.stringify({ type: 'turnComplete' }));
          }
        },
        onerror: (err) => {
          console.error('[voice/live] Gemini Live error:', err);
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: 'error', error: 'Live session interrupted' }));
          }
        },
        onclose: () => {
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.close();
          }
        },
      },
    });
  } catch (err) {
    console.error('[voice/live] Could not connect to Gemini Live:', err);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ type: 'error', error: 'Could not start live voice session' }));
      clientWs.close(1011, 'Upstream error');
    }
    return;
  }

  clientWs.on('message', (raw) => {
    if (!session || closed) return;
    try {
      const payload = JSON.parse(raw.toString()) as { audio?: string; text?: string };
      if (payload.audio) {
        session.sendRealtimeInput({
          audio: { data: payload.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (payload.text) {
        session.sendRealtimeInput({ text: payload.text });
      }
    } catch {
      // Ignore malformed client frames
    }
  });

  clientWs.on('close', () => {
    closed = true;
    try {
      session?.close();
    } catch {
      // ignore close errors
    }
  });
}
