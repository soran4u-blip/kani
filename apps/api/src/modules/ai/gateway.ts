import Anthropic from '@anthropic-ai/sdk';
import { CharacterDefinition, ChatMessage, SupportedLanguage } from '@kac/shared';
import { config } from '../../config.js';
import { getGeminiClient } from './geminiClient.js';

export interface ImageAttachment {
  base64: string;
  mimeType: string;
}

export interface ModelMessage {
  role: 'user' | 'assistant';
  content: string;
  image?: ImageAttachment;
}

export interface ModelCall {
  system: string;
  messages: ModelMessage[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

const REQUEST_TIMEOUT_MS = 60_000;

/**
 * Room for Claude's thinking as well as the reply: on current Claude models
 * thinking is always on and counts toward max_tokens, so a small cap can leave
 * no text at all. Reply length is set by the instructions, not this cap.
 */
const CLAUDE_MIN_MAX_TOKENS = 4096;

let anthropicClient: Anthropic | null = null;
function getAnthropicClient(apiKey: string): Anthropic {
  // callModel() already retries transient errors, so the SDK does not.
  const workspaceId = config.ai.anthropicWorkspaceId;
  anthropicClient ??= new Anthropic({
    apiKey,
    maxRetries: 0,
    timeout: REQUEST_TIMEOUT_MS,
    ...(workspaceId ? { defaultHeaders: { 'anthropic-workspace-id': workspaceId } } : {}),
  });
  return anthropicClient;
}

type ClaudeImageType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';
const CLAUDE_IMAGE_TYPES: string[] = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

/** True when a real provider is configured; false means mock replies. */
export function hasRealProvider(): boolean {
  return config.ai.provider !== 'mock' && Boolean(config.ai.apiKey);
}

/**
 * Sends one request to the configured provider and returns the text of the reply.
 * Every failure (HTTP error, empty answer, timeout, network) is a ProviderError.
 */
export async function callModel(call: ModelCall): Promise<string> {
  const delays = [600, 1400];
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestModel(call);
    } catch (err) {
      const status =
        err instanceof ProviderError
          ? err.status
          : typeof (err as { status?: unknown })?.status === 'number'
            ? (err as { status: number }).status
            : 0;
      const reason =
        err instanceof ProviderError
          ? err.detail
          : err instanceof Error && err.name === 'TimeoutError'
            ? 'timed out'
            : err instanceof Error
              ? err.message
              : String(err);

      const isTransient = status === 429 || status === 503 || status === 502;
      if (isTransient && attempt < delays.length) {
        await new Promise((r) => setTimeout(r, delays[attempt]));
        continue;
      }

      if (err instanceof ProviderError) throw err;
      throw new ProviderError(config.ai.provider, status, reason);
    }
  }
}

async function requestModel(call: ModelCall): Promise<string> {
  const { provider, apiKey, baseUrl } = config.ai;
  const model = call.model ?? config.ai.model;
  const maxTokens = call.maxTokens ?? 512;
  const temperature = call.temperature ?? 0.8;
  const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);

  // Anthropic and Gemini expect the conversation to open with a user turn.
  const firstUser = call.messages.findIndex((m) => m.role === 'user');
  const userFirst = firstUser > 0 ? call.messages.slice(firstUser) : call.messages;

  if (provider === 'openai' || provider === 'openai-compatible') {
    const endpoint = baseUrl
      ? `${baseUrl.replace(/\/$/, '')}/chat/completions`
      : 'https://api.openai.com/v1/chat/completions';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    };
    if (endpoint.includes('openrouter.ai')) {
      headers['HTTP-Referer'] = 'https://hawre.local';
      headers['X-Title'] = 'Hawre Kurdish Companion';
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: call.system }, ...call.messages],
        temperature,
      }),
    });
    if (!res.ok) throw new ProviderError(provider, res.status, await res.text());

    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new ProviderError(provider, 200, 'empty response');
    return text;
  }

  if (provider === 'anthropic') {
    const messages: Anthropic.Beta.BetaMessageParam[] = userFirst.map((m) => {
      if (m.role === 'user' && m.image && CLAUDE_IMAGE_TYPES.includes(m.image.mimeType)) {
        return {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: m.image.mimeType as ClaudeImageType,
                data: m.image.base64,
              },
            },
            { type: 'text', text: m.content || '(photo)' },
          ],
        };
      }
      return { role: m.role, content: m.content };
    });

    // No temperature: current Claude models reject sampling parameters.
    // Effort "low" suits short, warm chat replies and keeps them quick.
    // Server-side fallbacks: if a safety classifier declines, the API retries
    // the same request on a suitable model instead of failing the reply.
    const response = await getAnthropicClient(apiKey).beta.messages.create(
      {
        model,
        max_tokens: Math.max(maxTokens, CLAUDE_MIN_MAX_TOKENS),
        output_config: { effort: 'low' },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: call.system,
        messages,
      },
      { signal },
    );
    if (response.stop_reason === 'refusal') {
      throw new ProviderError(provider, 200, 'declined to answer');
    }
    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')
      .trim();
    if (!text) throw new ProviderError(provider, 200, 'empty response');
    return text;
  }

  if (provider === 'gemini') {
    const ai = getGeminiClient();
    const geminiModel = model || 'gemini-4-hydrogen';
    const isGemini4 = geminiModel.startsWith('gemini-4');

    const contents = userFirst.map((m) => {
      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];
      if (m.image) {
        parts.push({
          inlineData: {
            mimeType: m.image.mimeType,
            data: m.image.base64,
          },
        });
      }
      parts.push({ text: m.content });
      return {
        role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts,
      };
    });

    const response = await ai.models.generateContent({
      model: geminiModel,
      contents,
      config: {
        systemInstruction: call.system,
        ...(isGemini4 ? {} : { maxOutputTokens: maxTokens, temperature }),
      },
    });
    const text = response.text?.trim();
    if (!text) throw new ProviderError(provider, 200, 'empty response');
    return text;
  }

  throw new Error(`Unsupported AI provider: ${provider}`);
}

/** Error from the AI provider. `message` is safe to show to clients; `detail` is for logs. */
export class ProviderError extends Error {
  constructor(
    readonly provider: string,
    readonly status: number,
    readonly detail: string,
  ) {
    const safeDetail = detail.replace(/AIza[A-Za-z0-9_-]+/g, '[redacted]').slice(0, 200);
    super(`The AI provider (${provider}${status ? ` ${status}` : ''}) could not answer right now: ${safeDetail}`);
  }
}

// ---------------------------------------------------------------------------
// Companion replies

export interface GatewayInput {
  systemPrompt: string;
  history: ChatMessage[];
  userMessage: string;
  userImage?: ImageAttachment;
  character: CharacterDefinition;
  language: SupportedLanguage;
  userName: string;
  /** The name the user gave the companion, or its default name. */
  companionName?: string;
}

export interface GatewayResult {
  reply: string;
  providerUsed: string;
}

function mockReply(input: GatewayInput): GatewayResult {
  const { character, userMessage, userImage, language, userName } = input;
  const name = input.companionName ?? character.name[language];
  const photoNote = userImage
    ? language === 'en'
      ? 'Thanks for sharing this photo with me! '
      : 'سوپاس بۆ ناردنی ئەم وێنە جوانە! '
    : '';
  const reply =
    language === 'en'
      ? `${photoNote}I hear you, ${userName}. I'm ${name}, here with you. "${userMessage.slice(0, 40)}" — what part feels most important right now?`
      : `${photoNote}بە دڵ و گیان گوێت لێ دەگرم، ${userName}. من ${name}م و لێرەم. «${userMessage.slice(0, 40)}» چی زیاتر دڵتی سەرقاڵ کردووە؟`;
  return { reply, providerUsed: 'mock' };
}

export async function generateCompanionReply(input: GatewayInput): Promise<GatewayResult> {
  if (!hasRealProvider()) return mockReply(input);

  const reply = await callModel({
    system: input.systemPrompt,
    messages: [
      ...input.history
        .filter((m) => m.role !== 'system')
        .slice(-12)
        .map((m) => ({ role: m.role as ModelMessage['role'], content: m.content })),
      { role: 'user', content: input.userMessage, image: input.userImage },
    ],
  });
  return { reply, providerUsed: config.ai.provider };
}
