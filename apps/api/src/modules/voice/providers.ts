import { SupportedLanguage, VoiceOption } from '@kac/shared';
import { config } from '../../config.js';

/**
 * Speech providers sit behind this interface, so another service (Google,
 * ElevenLabs, a Kurdish speech model) can be added as one more implementation
 * and chosen with VOICE_PROVIDER.
 */
export interface VoiceProvider {
  readonly name: string;
  /** Speech to text is available. */
  readonly canTranscribe: boolean;
  /** Text to speech is available; otherwise the app uses the phone's own voice. */
  readonly canSpeak: boolean;
  transcribe(audio: Buffer, mimeType: string, language: SupportedLanguage): Promise<string>;
  speak(
    text: string,
    voice: VoiceOption,
    language: SupportedLanguage,
  ): Promise<{ audio: Buffer; mimeType: string }>;
}

export class VoiceError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** No speech service: hold-to-talk is off, replies are spoken on the phone. */
const noneProvider: VoiceProvider = {
  name: 'none',
  canTranscribe: false,
  canSpeak: false,
  async transcribe() {
    throw new VoiceError(501, 'Speech to text is not configured');
  },
  async speak() {
    throw new VoiceError(501, 'Text to speech is not configured');
  },
};

/** Stand-in for development: any recording becomes a fixed sentence. */
const mockProvider: VoiceProvider = {
  name: 'mock',
  canTranscribe: true,
  canSpeak: false,
  async transcribe(audio, _mime, language) {
    if (audio.length === 0) throw new VoiceError(400, 'Empty recording');
    return language === 'ckb'
      ? 'ئەمڕۆ ڕۆژێکی باش بوو، چووم بۆ پیاسە.'
      : 'Today was a good day, I went for a walk.';
  },
  async speak() {
    throw new VoiceError(501, 'The mock provider does not speak; the app uses the phone voice');
  },
};

/** Sorani sample text that steers transcription towards Sorani spelling. */
const SORANI_PROMPT = 'سڵاو، ئەمڕۆ چۆنی؟ من باشم، سوپاس. دەمەوێت قسە بکەین.';

/** The app's three voices mapped onto OpenAI voices. */
const OPENAI_VOICES: Record<string, string> = { warm: 'sage', bright: 'nova', deep: 'onyx' };

function openAiProvider(): VoiceProvider {
  const { apiKey, baseUrl, sttModel, ttsModel } = config.voice;
  const headers = { Authorization: `Bearer ${apiKey}` };
  const extension = (mime: string) =>
    mime.includes('webm') ? 'webm' : mime.includes('wav') ? 'wav' : mime.includes('mpeg') ? 'mp3' : 'm4a';

  return {
    name: 'openai',
    canTranscribe: true,
    canSpeak: true,
    async transcribe(audio, mimeType, language) {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(audio)], { type: mimeType }), `speech.${extension(mimeType)}`);
      form.append('model', sttModel);
      // There is no Sorani language code, so leave the language out for Sorani and
      // give a short Sorani prompt instead: it nudges the model towards Sorani
      // spelling in Arabic script rather than Arabic or Persian.
      if (language === 'en') form.append('language', 'en');
      else form.append('prompt', SORANI_PROMPT);
      const res = await fetch(`${baseUrl}/audio/transcriptions`, {
        method: 'POST',
        headers,
        body: form,
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new VoiceError(502, `Transcription failed: ${res.status}`);
      const body = (await res.json()) as { text?: string };
      return (body.text ?? '').trim();
    },
    async speak(text, voice, language) {
      const res = await fetch(`${baseUrl}/audio/speech`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: ttsModel,
          voice: OPENAI_VOICES[voice.id] ?? 'sage',
          input: text,
          speed: voice.rate,
          response_format: 'mp3',
          ...(ttsModel.startsWith('gpt-')
            ? {
                instructions: `Speak warmly and naturally${language === 'ckb' ? ' in Central Kurdish (Sorani)' : ''}.`,
              }
            : {}),
        }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!res.ok) throw new VoiceError(502, `Speech failed: ${res.status}`);
      return { audio: Buffer.from(await res.arrayBuffer()), mimeType: 'audio/mpeg' };
    },
  };
}

let cached: VoiceProvider | null = null;

export function voiceProvider(): VoiceProvider {
  if (cached) return cached;
  const { provider, apiKey } = config.voice;
  if (provider === 'openai' && apiKey) cached = openAiProvider();
  else if (provider === 'mock') cached = mockProvider;
  else {
    if (provider === 'openai') console.warn('[voice] VOICE_PROVIDER=openai but no key is set; voice is off');
    cached = noneProvider;
  }
  return cached;
}
