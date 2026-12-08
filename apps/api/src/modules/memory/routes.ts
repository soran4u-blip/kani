import { Router } from 'express';
import { z } from 'zod';
import { MemoryRecord, getCharacterById } from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';

export const memoryRouter = Router();

memoryRouter.use(requireAuth);

const categorySchema = z.enum(['preference', 'life_event', 'goal', 'pattern', 'note']);

memoryRouter.get(
  '/',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const requested =
      typeof req.query.characterId === 'string' ? req.query.characterId : undefined;
    // Old clients may still send a legacy id; map it to the current one.
    const characterId = requested ? (getCharacterById(requested)?.id ?? requested) : undefined;
    res.json({ memories: await repo().listMemories(req.auth!.userId, characterId) });
  }),
);

const createMemorySchema = z.object({
  characterId: z.string().refine((id) => Boolean(getCharacterById(id)), 'Unknown character'),
  category: categorySchema.default('note'),
  content: z.string().trim().min(1).max(300),
});

memoryRouter.post(
  '/',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = createMemorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid memory payload' });
      return;
    }

    const now = new Date().toISOString();
    const memory: MemoryRecord = {
      id: newId('mem'),
      userId: req.auth!.userId,
      characterId: getCharacterById(parsed.data.characterId)!.id,
      category: parsed.data.category,
      content: parsed.data.content,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    await repo().createMemories([memory]);
    res.status(201).json({ memory });
  }),
);

const updateMemorySchema = z.object({
  content: z.string().trim().min(1).max(300).optional(),
  category: categorySchema.optional(),
  isActive: z.boolean().optional(),
});

memoryRouter.patch(
  '/:id',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const existing = await repo().getMemory(String(req.params.id));
    if (!existing || existing.userId !== req.auth!.userId) {
      res.status(404).json({ error: 'Memory not found' });
      return;
    }

    const parsed = updateMemorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid memory update' });
      return;
    }

    const updated = await repo().updateMemory(existing.id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Memory not found' });
      return;
    }
    res.json({ memory: updated });
  }),
);

memoryRouter.delete(
  '/:id',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const existing = await repo().getMemory(String(req.params.id));
    if (!existing || existing.userId !== req.auth!.userId) {
      res.status(404).json({ error: 'Memory not found' });
      return;
    }

    await repo().deleteMemory(existing.id);
    res.json({ deleted: true });
  }),
);
