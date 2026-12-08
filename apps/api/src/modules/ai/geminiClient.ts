import { GoogleGenAI } from '@google/genai';
import { config } from '../../config.js';

let standardClient: GoogleGenAI | null = null;
let v1betaClient: GoogleGenAI | null = null;

function resolveKey(): string {
  return config.ai.apiKey || config.voice.apiKey || process.env.GEMINI_API_KEY || '';
}

/** Shared `@google/genai` client for standard text, vision, and transcription. */
export function getGeminiClient(): GoogleGenAI {
  if (!standardClient) {
    standardClient = new GoogleGenAI({
      apiKey: resolveKey(),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return standardClient;
}

/** Module-scope `v1beta` `@google/genai` client required for TTS (`speechConfig`) and Live API. */
export function getGeminiV1BetaClient(): GoogleGenAI {
  if (!v1betaClient) {
    v1betaClient = new GoogleGenAI({
      apiKey: resolveKey(),
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return v1betaClient;
}
