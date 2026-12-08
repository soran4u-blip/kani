import { Router } from 'express';
import { z } from 'zod';
import {
  MAX_COMPANION_NAME_LENGTH,
  SPIRIT_ACCESSORIES,
  SPIRIT_COLORS,
  UserProfile,
  VALLEY_PROPS,
  VOICE_OPTIONS,
  normalizeCompanionName,
} from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { AuthenticatedRequest, requireAuth, signUserToken } from '../../middleware/auth.js';
import { hashPassword, verifyPassword } from './passwords.js';

export const authRouter = Router();

const registerSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  email: z.string().trim().email().max(120).optional(),
  password: z.string().min(8).max(128).optional(),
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
        details: z.flattenError(parsed.error),
      });
      return;
    }

    const email = parsed.data.email?.toLowerCase();
    if (email) {
      const existing = await repo().getUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists' });
        return;
      }
    }

    const passwordHash = parsed.data.password ? hashPassword(parsed.data.password) : undefined;
    const user: UserProfile = {
      id: newId('usr'),
      email,
      displayName: parsed.data.displayName,
      preferredLanguage: parsed.data.preferredLanguage,
      isAdultVerified: true,
      aiDisclosureAccepted: true,
      memoryPaused: false,
      notificationsEnabled: false,
      onboardingCompleted: false,
      accessoryId: 'none',
      spiritColor: 'sage',
      placedProps: [],
      checkinHour: 20,
      createdAt: new Date().toISOString(),
    };

    await repo().createUser(user, passwordHash);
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
      metadata: { language: user.preferredLanguage, hasEmail: Boolean(email) },
    });

    const token = signUserToken({ userId: user.id, displayName: user.displayName });
    res.status(201).json({ token, user });
  }),
);

const loginSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(1).max(128),
});

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const found = await repo().getUserByEmail(parsed.data.email);
    if (!found || !verifyPassword(parsed.data.password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const token = signUserToken({ userId: found.user.id, displayName: found.user.displayName });
    await repo().logEvent({ userId: found.user.id, eventName: 'user_signed_in' });
    res.json({ token, user: found.user });
  }),
);

const claimSchema = z.object({
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(128),
});

authRouter.post(
  '/claim-account',
  requireAuth,
  asyncHandler<AuthenticatedRequest>(async (req, res) => {
    const parsed = claimSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email and password (8+ chars) are required' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await repo().getUserByEmail(email);
    if (existing && existing.user.id !== req.auth!.userId) {
      res.status(409).json({ error: 'This email is already used by another account' });
      return;
    }

    const updated = await repo().setUserCredentials(
      req.auth!.userId,
      email,
      hashPassword(parsed.data.password),
    );
    if (!updated) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: updated });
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

const accessoryIds = new Set(SPIRIT_ACCESSORIES.map((a) => a.id));
const colorIds = new Set(SPIRIT_COLORS.map((c) => c.id));
const propIds = new Set(VALLEY_PROPS.map((p) => p.id));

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
  accessoryId: z
    .string()
    .refine((id) => accessoryIds.has(id as never), 'Unknown accessory')
    .optional(),
  spiritColor: z
    .string()
    .refine((id) => colorIds.has(id as never), 'Unknown spirit color')
    .optional(),
  placedProps: z
    .array(
      z.object({
        id: z.string().refine((id) => propIds.has(id as never), 'Unknown prop'),
        slot: z.number().int().min(0).max(4),
      }),
    )
    .max(5)
    .optional(),
  planItems: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        category: z.enum(['goal', 'plan', 'list']),
        title: z.string().trim().min(1).max(160),
        done: z.boolean(),
        createdAt: z.string().min(1).max(60),
      }),
    )
    .max(50)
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

    const { companionName, accessoryId, spiritColor, placedProps, planItems, ...rest } = parsed.data;
    const patch: Parameters<ReturnType<typeof repo>['updateUser']>[1] = {
      ...rest,
      ...(accessoryId !== undefined
        ? { accessoryId: accessoryId as UserProfile['accessoryId'] }
        : {}),
      ...(spiritColor !== undefined
        ? { spiritColor: spiritColor as UserProfile['spiritColor'] }
        : {}),
      ...(placedProps !== undefined
        ? { placedProps: placedProps as UserProfile['placedProps'] }
        : {}),
      ...(planItems !== undefined
        ? { planItems: planItems as UserProfile['planItems'] }
        : {}),
    };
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
