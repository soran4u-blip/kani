import { SupportedLanguage, VoiceOption } from '@kac/shared';
import { config } from '../../config.js';
import { getGeminiClient, getGeminiV1BetaClient } from '../ai/geminiClient.js';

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

/** The app's three voices mapped onto OpenAI and Gemini voices. */
const OPENAI_VOICES: Record<string, string> = { warm: 'sage', bright: 'nova', deep: 'onyx' };
const GEMINI_VOICES: Record<string, string> = { warm: 'Kore', bright: 'Zephyr', deep: 'Charon' };

function geminiVoiceProvider(): VoiceProvider {
  return {
    name: 'gemini',
    canTranscribe: true,
    canSpeak: true,
    async transcribe(audio, mimeType, language) {
      if (audio.length === 0) throw new VoiceError(400, 'Empty recording');
      try {
        const ai = getGeminiClient();
        const prompt =
          language === 'ckb'
            ? `Transcribe this spoken audio accurately in Central Kurdish (Sorani, Arabic script) or English if spoken in English. Return ONLY the transcribed text, with no commentary. Example Sorani style: ${SORANI_PROMPT}`
            : 'Transcribe this spoken audio accurately in English or Central Kurdish if spoken. Return ONLY the transcribed text.';
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || 'audio/webm',
                  data: audio.toString('base64'),
                },
              },
              { text: prompt },
            ],
          },
        });
        return (response.text ?? '').trim();
      } catch (err) {
        console.error('[voice] Gemini transcription failed:', err);
        throw new VoiceError(502, 'Gemini transcription failed');
      }
    },
    async speak(text, voice, language) {
      try {
        const ttsAi = getGeminiV1BetaClient();
        const voiceName = GEMINI_VOICES[voice.id] ?? 'Kore';
        const style =
          language === 'ckb'
            ? 'Warm, gentle, friendly Kurdish companion speaking naturally'
            : 'Warm, gentle, friendly mountain spirit companion';
        const response = await ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text,
                  speechMetadata: { style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) throw new VoiceError(502, 'Empty Gemini audio response');
        return { audio: Buffer.from(base64Audio, 'base64'), mimeType: 'audio/wav' };
      } catch (err) {
        if (err instanceof VoiceError) throw err;
        console.error('[voice] Gemini TTS failed:', err);
        throw new VoiceError(502, 'Gemini speech synthesis failed');
      }
    },
  };
}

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
  if (provider === 'gemini' && apiKey) cached = geminiVoiceProvider();
  else if (provider === 'openai' && apiKey) cached = openAiProvider();
  else if (provider === 'mock') cached = mockProvider;
  else {
    if (provider === 'openai' || provider === 'gemini') {
      console.warn(`[voice] VOICE_PROVIDER=${provider} but no key is set; voice is off`);
    }
    cached = noneProvider;
  }
  return cached;
}
