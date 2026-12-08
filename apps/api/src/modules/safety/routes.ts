import { Router } from 'express';
import { z } from 'zod';
import { SafetyReport } from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';

export const safetyRouter = Router();

safetyRouter.use(requireAuth);

const createReportSchema = z.object({
  conversationId: z.string().optional(),
  messageId: z.string().optional(),
  reason: z.string().trim().min(2).max(120),
  details: z.string().max(1000).optional(),
});

safetyRouter.post(
  '/reports',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = createReportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid report payload' });
      return;
    }

    const report: SafetyReport = {
      id: newId('rpt'),
      userId: req.auth!.userId,
      conversationId: parsed.data.conversationId,
      messageId: parsed.data.messageId,
      reason: parsed.data.reason,
      details: parsed.data.details,
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    await repo().createReport(report);
    res.status(201).json({ report });
  }),
);
