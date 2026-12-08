import { CharacterDefinition, ChatMessage, SupportedLanguage } from '@kac/shared';
import { config } from '../../config.js';

export interface ModelMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ModelCall {
  system: string;
  messages: ModelMessage[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

const REQUEST_TIMEOUT_MS = 60_000;

/** True when a real provider is configured; false means mock replies. */
export function hasRealProvider(): boolean {
  return config.ai.provider !== 'mock' && Boolean(config.ai.apiKey);
}

/**
 * Sends one request to the configured provider and returns the text of the reply.
 * Every failure (HTTP error, empty answer, timeout, network) is a ProviderError.
 */
export async function callModel(call: ModelCall): Promise<string> {
  try {
    return await requestModel(call);
  } catch (err) {
    if (err instanceof ProviderError) throw err;
    const reason = err instanceof Error && err.name === 'TimeoutError' ? 'timed out' : String(err);
    throw new ProviderError(config.ai.provider, 0, reason);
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
        // No max_tokens: reasoning models (e.g. behind openrouter/free) spend that budget
        // on thinking and can return an empty answer.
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
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature,
        system: call.system,
        messages: userFirst,
      }),
    });
    if (!res.ok) throw new ProviderError(provider, res.status, await res.text());

    const data = (await res.json()) as { content?: Array<{ type?: string; text?: string }> };
    const text = data.content
      ?.filter((b) => b.type === 'text')
      .map((b) => b.text ?? '')
      .join('')
      .trim();
    if (!text) throw new ProviderError(provider, 200, 'empty response');
    return text;
  }

  if (provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent`;
    const res = await fetch(endpoint, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: call.system }] },
        contents: userFirst.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig: { maxOutputTokens: maxTokens, temperature },
      }),
    });
    if (!res.ok) throw new ProviderError(provider, res.status, await res.text());

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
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
    super(`The AI provider (${provider}) could not answer right now.`);
  }
}

// ---------------------------------------------------------------------------
// Companion replies

export interface GatewayInput {
  systemPrompt: string;
  history: ChatMessage[];
  userMessage: string;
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
  const { character, userMessage, language, userName } = input;
  const name = input.companionName ?? character.name[language];
  const reply =
    language === 'en'
      ? `I hear you, ${userName}. I'm ${name}, here with you. "${userMessage.slice(0, 40)}" — what part feels most important right now?`
      : `بە دڵ و گیان گوێت لێ دەگرم، ${userName}. من ${name}م و لێرەم. «${userMessage.slice(0, 40)}» چی زیاتر دڵتی سەرقاڵ کردووە؟`;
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
      { role: 'user', content: input.userMessage },
    ],
  });
  return { reply, providerUsed: config.ai.provider };
}
