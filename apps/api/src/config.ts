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
const rawAiModel = process.env.AI_MODEL || '';
const aiModel =
  aiProvider === 'gemini'
    ? rawAiModel.startsWith('gemini-')
      ? rawAiModel
      : 'gemini-4-hydrogen'
    : rawAiModel || 'gpt-4o-mini';
const voiceProvider = (process.env.VOICE_PROVIDER || (envGeminiKey ? 'gemini' : 'none')) as
  | 'none'
  | 'mock'
  | 'openai'
  | 'gemini';

export const config = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-kurdish-companion-secret',
  adminApiKey: process.env.ADMIN_API_KEY ?? 'dev-admin-key',
  databaseUrl: process.env.DATABASE_URL ?? '',
  /**
   * Production refuses to run on in-memory storage (every user's data would be
   * lost on restart) unless this is set to `true`, e.g. for a throwaway demo.
   */
  allowMemoryStorage: process.env.ALLOW_MEMORY_STORAGE === 'true',
  ai: {
    provider: aiProvider,
    apiKey: aiApiKey,
    model: aiModel,
    baseUrl: process.env.AI_BASE_URL ?? '',
    /**
     * Claude only: needed when AI_API_KEY is an organization-wide key that is
     * not tied to one workspace; names the workspace the requests belong to.
     */
    anthropicWorkspaceId: process.env.ANTHROPIC_WORKSPACE_ID ?? '',
    /** Model used to pick out memories; defaults to AI_MODEL. A small, cheap model is enough. */
    memoryModel: process.env.AI_MEMORY_MODEL || aiModel,
  },
  voice: {
    /**
     * Speech-to-text, text-to-speech, and Live API voice.
     * `gemini`: uses GEMINI_API_KEY automatically (`gemini-3.5-transcribe`,
     * `gemini-3.8-flash-lite-tts`, `gemini-4-live`).
     */
    provider: voiceProvider,
    /** Falls back to GEMINI_API_KEY or AI_API_KEY when matching provider is active. */
    apiKey:
      process.env.VOICE_API_KEY ||
      (voiceProvider === 'gemini'
        ? envGeminiKey || aiApiKey
        : process.env.AI_PROVIDER === 'openai'
          ? (process.env.AI_API_KEY ?? '')
          : ''),
    baseUrl: (process.env.VOICE_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    sttModel: process.env.VOICE_STT_MODEL || 'gpt-4o-transcribe',
    ttsModel: process.env.VOICE_TTS_MODEL || 'gpt-4o-mini-tts',
  },
};

/** Placeholder secrets from the code and .env.example; never valid in production. */
export const DEV_ADMIN_KEYS = ['dev-admin-key'];
const DEV_JWT_SECRETS = ['dev-kurdish-companion-secret', 'change-me-in-production-kurdish-companion-secret'];

/**
 * Stops a production server from starting with placeholder secrets: anyone who
 * knows them (they are in the public repo) could sign in as any user or open
 * the admin panel.
 */
export function assertProductionSecrets(): void {
  if (config.nodeEnv !== 'production') return;
  const problems: string[] = [];
  if (DEV_JWT_SECRETS.includes(config.jwtSecret) || config.jwtSecret.length < 32) {
    problems.push('JWT_SECRET must be set to a random value of at least 32 characters');
  }
  if (DEV_ADMIN_KEYS.includes(config.adminApiKey) || config.adminApiKey.length < 16) {
    problems.push('ADMIN_API_KEY must be set to a random value of at least 16 characters');
  }
  if (problems.length) {
    throw new Error(`[config] Refusing to start in production:\n  - ${problems.join('\n  - ')}`);
  }
}
