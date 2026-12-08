import { Router } from 'express';
import { z } from 'zod';
import { voiceOptionFor } from '@kac/shared';
import { repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';
import { config } from '../../config.js';
import { VoiceError, voiceProvider } from './providers.js';

export const voiceRouter = Router();

voiceRouter.use(requireAuth);

/** About one minute of compressed speech. */
const MAX_AUDIO_BYTES = 6 * 1024 * 1024;

/** What the app can use: when canSpeak is false it speaks with the phone's voice. */
voiceRouter.get('/status', (_req, res) => {
  const p = voiceProvider();
  const canLive = config.voice.provider === 'gemini' && Boolean(config.voice.apiKey);
  res.json({ provider: p.name, canTranscribe: p.canTranscribe, canSpeak: p.canSpeak, canLive });
});

const transcribeSchema = z.object({
  /** Base64 of the recording. */
  audio: z.string().min(1),
  mimeType: z.string().regex(/^audio\/[\w.+-]+$/).default('audio/m4a'),
  language: z.enum(['ckb', 'en']).default('ckb'),
});

voiceRouter.post(
  '/transcribe',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = transcribeSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid recording' });
      return;
    }
    const audio = Buffer.from(parsed.data.audio, 'base64');
    if (audio.length > MAX_AUDIO_BYTES) {
      res.status(413).json({ error: 'Recording is too long' });
      return;
    }
    try {
      const text = await voiceProvider().transcribe(audio, parsed.data.mimeType, parsed.data.language);
      res.json({ text });
    } catch (err) {
      if (err instanceof VoiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      throw err;
    }
  }),
);

const speakSchema = z.object({
  text: z.string().trim().min(1).max(1200),
  language: z.enum(['ckb', 'en']).default('ckb'),
  /** To preview a voice before choosing it; defaults to the user's voice. */
  voiceId: z.string().optional(),
});

/** Speaks text in the user's chosen voice; returns base64 audio. */
voiceRouter.post(
  '/speak',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = speakSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid text' });
      return;
    }
    const user = await repo().getUser(req.auth!.userId);
    try {
      const { audio, mimeType } = await voiceProvider().speak(
        parsed.data.text,
        voiceOptionFor(parsed.data.voiceId ?? user?.voiceId),
        parsed.data.language,
      );
      res.json({ audio: audio.toString('base64'), mimeType });
    } catch (err) {
      if (err instanceof VoiceError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      throw err;
    }
  }),
);
