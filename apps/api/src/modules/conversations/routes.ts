import { Response, Router } from 'express';
import { z } from 'zod';
import {
  ChatMessage,
  Conversation,
  COMPANION,
  UserProfile,
  companionNameFor,
  greetingFor,
} from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';
import { ProviderError } from '../ai/gateway.js';
import { quotaForUser } from '../subscriptions/routes.js';
import { runExchange } from './exchange.js';

export const conversationsRouter = Router();

conversationsRouter.use(requireAuth);

conversationsRouter.get(
  '/',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    res.json({ conversations: await repo().listConversations(req.auth!.userId) });
  }),
);

const createConversationSchema = z.object({
  language: z.enum(['ckb', 'en']).default('ckb'),
});

conversationsRouter.post(
  '/',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = createConversationSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid conversation payload' });
      return;
    }

    const { language } = parsed.data;
    const user = await repo().getUser(req.auth!.userId);
    const now = new Date().toISOString();
    const conversation: Conversation = {
      id: newId('conv'),
      userId: req.auth!.userId,
      characterId: COMPANION.id,
      title: companionNameFor(user, language),
      language,
      createdAt: now,
      updatedAt: now,
    };
    const greeting: ChatMessage = {
      id: newId('msg'),
      conversationId: conversation.id,
      role: 'assistant',
      content: greetingFor(user, language),
      createdAt: now,
    };

    await repo().createConversation(conversation, [greeting]);
    res.status(201).json({ conversation, messages: [greeting] });
  }),
);

/** Loads the conversation and user for a request, or answers 404 and returns null. */
async function loadOwned(
  req: AuthenticatedRequest,
  res: Response,
): Promise<{ conversation: Conversation; user: UserProfile } | null> {
  const [conversation, user] = await Promise.all([
    repo().getConversation(String(req.params.id)),
    repo().getUser(req.auth!.userId),
  ]);
  if (!conversation || !user || conversation.userId !== user.id) {
    res.status(404).json({ error: 'Conversation not found' });
    return null;
  }
  return { conversation, user };
}

conversationsRouter.get(
  '/:id/messages',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const owned = await loadOwned(req, res);
    if (!owned) return;
    const messages = await repo().listMessages(owned.conversation.id, 200);
    res.json({ conversation: owned.conversation, messages });
  }),
);

const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(2000),
  image: z
    .object({
      base64: z.string().min(16).max(4_500_000),
      mimeType: z.string().regex(/^image\/(jpeg|jpg|png|webp|gif)$/i),
    })
    .optional(),
  language: z.enum(['ckb', 'en']).optional(),
});

function providerFailure(err: unknown): string {
  if (err instanceof ProviderError) {
    console.error(`[AI] ${err.provider} ${err.status}: ${err.detail.slice(0, 500)}`);
    return err.message;
  }
  throw err;
}

conversationsRouter.post(
  '/:id/messages',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const owned = await loadOwned(req, res);
    if (!owned) return;

    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }

    const { quota } = await quotaForUser(owned.user.id);
    if (quota.usedToday >= quota.dailyLimit) {
      res.status(429).json({ error: 'Daily message limit reached', quota });
      return;
    }

    try {
      const result = await runExchange({
        ...owned,
        content: parsed.data.content,
        image: parsed.data.image,
        language: parsed.data.language ?? owned.user.preferredLanguage,
        timeZone: req.header('x-time-zone'),
        location: req.header('x-user-location'),
      });
      res.status(201).json({
        ...result,
        quota: { ...quota, usedToday: quota.usedToday + 1 },
      });
    } catch (err) {
      res.status(502).json({ error: providerFailure(err) });
    }
  }),
);

conversationsRouter.post(
  '/:id/messages/stream',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const owned = await loadOwned(req, res);
    if (!owned) return;

    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }

    const { quota } = await quotaForUser(owned.user.id);
    if (quota.usedToday >= quota.dailyLimit) {
      res.status(429).json({ error: 'Daily message limit reached', quota });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    const send = (payload: unknown) => res.write(`data: ${JSON.stringify(payload)}\n\n`);

    try {
      // The reply is generated in full, then sent word by word.
      const result = await runExchange({
        ...owned,
        content: parsed.data.content,
        image: parsed.data.image,
        language: parsed.data.language ?? owned.user.preferredLanguage,
        timeZone: req.header('x-time-zone'),
        location: req.header('x-user-location'),
      });
      for (const chunk of result.assistantMessage.content.split(/(\s+)/)) {
        send({ type: 'delta', text: chunk });
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      send({ type: 'done', ...result, quota: { ...quota, usedToday: quota.usedToday + 1 } });
    } catch (err) {
      let message = 'Something went wrong';
      try {
        message = providerFailure(err);
      } catch (unexpected) {
        console.error('[API] Stream failed:', unexpected);
      }
      send({ type: 'error', error: message });
    }
    res.end();
  }),
);
