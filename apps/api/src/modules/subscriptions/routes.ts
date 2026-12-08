import { Router } from 'express';
import { z } from 'zod';
import { SubscriptionRecord, UsageQuota } from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.js';

export const subscriptionsRouter = Router();

subscriptionsRouter.use(requireAuth);

export function utcDayStartIso(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

export async function quotaForUser(userId: string): Promise<{ subscription: SubscriptionRecord; quota: UsageQuota }> {
  let sub = await repo().getSubscription(userId);
  if (!sub) {
    sub = await repo().saveSubscription({
      id: newId('sub'),
      userId,
      tier: 'free',
      status: 'active',
      dailyMessageLimit: 25,
      voiceMinutesAllocated: 0,
    });
  }
  const usedToday = await repo().countUserMessagesSince(userId, utcDayStartIso());
  return {
    subscription: sub,
    quota: {
      usedToday,
      dailyLimit: sub.dailyMessageLimit,
      tier: sub.tier,
    },
  };
}

subscriptionsRouter.get(
  '/me',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    res.json(await quotaForUser(req.auth!.userId));
  }),
);

const selectTierSchema = z.object({
  tier: z.enum(['free', 'premium_monthly', 'premium_annual']),
});

subscriptionsRouter.post(
  '/select',
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = selectTierSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid subscription tier' });
      return;
    }

    // Premium billing is not integrated yet. Never let a client grant itself
    // paid entitlements by calling this endpoint directly.
    if (parsed.data.tier !== 'free') {
      res.status(409).json({ error: 'Premium plans are not available until billing is enabled.' });
      return;
    }

    const userId = req.auth!.userId;
    const existing = await repo().getSubscription(userId);
    const isPremium = false;

    const updated: SubscriptionRecord = {
      id: existing?.id ?? newId('sub'),
      userId,
      tier: parsed.data.tier,
      status: 'active',
      dailyMessageLimit: isPremium ? 500 : 25,
      voiceMinutesAllocated: isPremium ? 60 : 0,
      currentPeriodEnd: isPremium
        ? new Date(
            Date.now() + (parsed.data.tier === 'premium_annual' ? 365 : 30) * 24 * 60 * 60 * 1000,
          ).toISOString()
        : undefined,
    };

    await repo().saveSubscription(updated);
    await repo().logEvent({
      userId,
      eventName: 'subscription_selected',
      metadata: { tier: parsed.data.tier },
    });

    res.json(await quotaForUser(userId));
  }),
);
