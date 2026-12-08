import { Router } from 'express';
import { z } from 'zod';
import { SubscriptionRecord } from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';

export const subscriptionsRouter = Router();

subscriptionsRouter.use(requireAuth);

subscriptionsRouter.get(
  '/me',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const sub = await repo().getSubscription(req.auth!.userId);
    if (!sub) {
      res.status(404).json({ error: 'Subscription not found' });
      return;
    }
    res.json({ subscription: sub });
  }),
);

const selectTierSchema = z.object({
  tier: z.enum(['free', 'premium_monthly', 'premium_annual']),
});

// NOTE: no payment check yet. Any signed-in user can switch to premium.
subscriptionsRouter.post(
  '/select',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = selectTierSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid subscription tier' });
      return;
    }

    const userId = req.auth!.userId;
    const existing = await repo().getSubscription(userId);
    const isPremium = parsed.data.tier !== 'free';

    const updated: SubscriptionRecord = {
      id: existing?.id ?? newId('sub'),
      userId,
      tier: parsed.data.tier,
      status: 'active',
      dailyMessageLimit: isPremium ? 500 : 25,
      voiceMinutesAllocated: isPremium ? 60 : 0,
      currentPeriodEnd: isPremium
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        : undefined,
    };

    await repo().saveSubscription(updated);
    await repo().logEvent({
      userId,
      eventName: 'subscription_selected',
      metadata: { tier: parsed.data.tier },
    });

    res.json({ subscription: updated });
  }),
);
