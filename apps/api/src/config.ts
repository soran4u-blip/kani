import dotenv from 'dotenv';

dotenv.config({ path: '../../.env' });
dotenv.config();

export type AIProvider = 'openai' | 'anthropic' | 'gemini' | 'openai-compatible' | 'mock';

const envGeminiKey =
  process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    ? process.env.GEMINI_API_KEY
    : '';
const aiProvider = (process.env.AI_PROVIDER || (envGeminiKey ? 'gemini' : 'mock')) as AIProvider;
const aiApiKey = process.env.AI_API_KEY || (aiProvider === 'gemini' ? envGeminiKey : '');
const aiModel =
  process.env.AI_MODEL || (aiProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini');

export const config = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-kurdish-companion-secret',
  adminApiKey: process.env.ADMIN_API_KEY ?? 'dev-admin-key',
  databaseUrl: process.env.DATABASE_URL ?? '',
  ai: {
    provider: aiProvider,
    apiKey: aiApiKey,
    model: aiModel,
    baseUrl: process.env.AI_BASE_URL ?? '',
    /** Model used to pick out memories; defaults to AI_MODEL. A small, cheap model is enough. */
    memoryModel: process.env.AI_MEMORY_MODEL || aiModel,
  },
  voice: {
    /**
     * Speech-to-text and text-to-speech. `none` (default): the app speaks with the
     * phone's own voice and hold-to-talk is off. `mock`: transcription returns a
     * fixed sentence, for testing the flow. `openai`: OpenAI or a compatible API.
     */
    provider: (process.env.VOICE_PROVIDER ?? 'none') as 'none' | 'mock' | 'openai',
    /** Falls back to AI_API_KEY when the chat provider is OpenAI too. */
    apiKey:
      process.env.VOICE_API_KEY ||
      (process.env.AI_PROVIDER === 'openai' ? (process.env.AI_API_KEY ?? '') : ''),
    baseUrl: (process.env.VOICE_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    sttModel: process.env.VOICE_STT_MODEL || 'gpt-4o-transcribe',
    ttsModel: process.env.VOICE_TTS_MODEL || 'gpt-4o-mini-tts',
  },
};
