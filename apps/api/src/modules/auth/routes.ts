import { Router } from 'express';
import { z } from 'zod';
import { MAX_COMPANION_NAME_LENGTH, UserProfile, VOICE_OPTIONS, normalizeCompanionName } from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth, signUserToken } from '../../middleware/auth.js';

export const authRouter = Router();

const registerSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  email: z.string().email().optional(),
  preferredLanguage: z.enum(['ckb', 'en']).default('ckb'),
  isAdultVerified: z.literal(true),
  aiDisclosureAccepted: z.literal(true),
});

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed. Must be 18+ and accept AI disclosure.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const user: UserProfile = {
      id: newId('usr'),
      email: parsed.data.email,
      displayName: parsed.data.displayName,
      preferredLanguage: parsed.data.preferredLanguage,
      isAdultVerified: true,
      aiDisclosureAccepted: true,
      memoryPaused: false,
      notificationsEnabled: false,
      onboardingCompleted: false,
      checkinHour: 20,
      createdAt: new Date().toISOString(),
    };

    await repo().createUser(user);
    await repo().saveSubscription({
      id: newId('sub'),
      userId: user.id,
      tier: 'free',
      status: 'active',
      dailyMessageLimit: 25,
      voiceMinutesAllocated: 0,
    });
    await repo().logEvent({
      userId: user.id,
      eventName: 'user_registered',
      metadata: { language: user.preferredLanguage },
    });

    const token = signUserToken({ userId: user.id, displayName: user.displayName });
    res.status(201).json({ token, user });
  }),
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const user = await repo().getUser(req.auth!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user });
  }),
);

const updateProfileSchema = z.object({
  preferredLanguage: z.enum(['ckb', 'en']).optional(),
  notificationsEnabled: z.boolean().optional(),
  memoryPaused: z.boolean().optional(),
  onboardingCompleted: z.boolean().optional(),
  /** Empty string or null goes back to the companion's default name. */
  companionName: z.string().max(MAX_COMPANION_NAME_LENGTH * 2).nullable().optional(),
  voiceId: z
    .string()
    .refine((id) => VOICE_OPTIONS.some((v) => v.id === id), 'Unknown voice')
    .optional(),
  checkinHour: z.number().int().min(0).max(23).optional(),
});

authRouter.patch(
  '/me',
  requireAuth,
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid profile update' });
      return;
    }

    const { companionName, ...rest } = parsed.data;
    const patch: Parameters<ReturnType<typeof repo>['updateUser']>[1] = { ...rest };
    if (companionName !== undefined) {
      if (companionName === null || companionName.trim() === '') {
        patch.companionName = null;
      } else {
        const name = normalizeCompanionName(companionName);
        if (!name) {
          res.status(400).json({ error: `Name must be 1 to ${MAX_COMPANION_NAME_LENGTH} characters` });
          return;
        }
        patch.companionName = name;
      }
    }

    const updated = await repo().updateUser(req.auth!.userId, patch);
    if (!updated) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: updated });
  }),
);
