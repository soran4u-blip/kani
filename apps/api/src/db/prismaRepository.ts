import { Prisma, PrismaClient } from '@prisma/client';
import type {
  AnalyticsSummary,
  ChatMessage,
  Conversation,
  DailyMoment,
  JournalEntry,
  MemoryCategory,
  MemoryRecord,
  PlacedValleyProp,
  PlanItem,
  SafetyReport,
  SpiritAccessoryId,
  SpiritColorId,
  SubscriptionRecord,
  SubscriptionStatus,
  SubscriptionTier,
  SupportedLanguage,
  UserProfile,
} from '@kac/shared';
import type { AnalyticsItem, MemoryPatch, Repository, UserPatch } from './repository.js';

type UserRow = Prisma.UserGetPayload<object>;
type ConversationRow = Prisma.ConversationGetPayload<object>;
type MessageRow = Prisma.MessageGetPayload<object>;
type MemoryRow = Prisma.MemoryRecordGetPayload<object>;
type SubscriptionRow = Prisma.SubscriptionGetPayload<object>;
type ReportRow = Prisma.ReportGetPayload<object>;

const iso = (d: Date) => d.toISOString();

const toUser = (u: UserRow): UserProfile => ({
  id: u.id,
  email: u.email ?? undefined,
  displayName: u.displayName,
  preferredLanguage: u.preferredLanguage as SupportedLanguage,
  isAdultVerified: u.isAdultVerified,
  aiDisclosureAccepted: u.aiDisclosureAccepted,
  memoryPaused: u.memoryPaused,
  notificationsEnabled: u.notificationsEnabled,
  selectedCharacterId: u.selectedCharacterId ?? undefined,
  readingArchetype: u.readingArchetype ?? undefined,
  onboardingCompleted: u.onboardingCompleted,
  companionName: u.companionName ?? undefined,
  voiceId: u.voiceId ?? undefined,
  accessoryId: (u.accessoryId as SpiritAccessoryId | null) ?? undefined,
  spiritColor: (u.spiritColor as SpiritColorId | null) ?? undefined,
  placedProps: Array.isArray(u.placedProps) ? (u.placedProps as unknown as PlacedValleyProp[]) : undefined,
  planItems: Array.isArray(u.planItems) ? (u.planItems as unknown as PlanItem[]) : undefined,
  storyChapter: u.storyChapter ?? 0,
  storyLastDay: u.storyLastDay ?? undefined,
  checkinHour: u.checkinHour,
  createdAt: iso(u.createdAt),
});

type JournalRow = Prisma.JournalEntryGetPayload<object>;
const toJournal = (j: JournalRow): JournalEntry => ({
  id: j.id,
  userId: j.userId,
  conversationId: j.conversationId ?? undefined,
  content: j.content,
  createdAt: iso(j.createdAt),
});

const toConversation = (c: ConversationRow): Conversation => ({
  id: c.id,
  userId: c.userId,
  characterId: c.characterId,
  title: c.title,
  language: c.language as SupportedLanguage,
  createdAt: iso(c.createdAt),
  updatedAt: iso(c.updatedAt),
});

const toMessage = (m: MessageRow): ChatMessage => ({
  id: m.id,
  conversationId: m.conversationId,
  role: m.role as ChatMessage['role'],
  content: m.content,
  imageDataUrl: m.imageDataUrl ?? undefined,
  createdAt: iso(m.createdAt),
});

const toMemory = (m: MemoryRow): MemoryRecord => ({
  id: m.id,
  userId: m.userId,
  characterId: m.characterId,
  category: m.category as MemoryCategory,
  content: m.content,
  sourceMessageId: m.sourceMessageId ?? undefined,
  isActive: m.isActive,
  createdAt: iso(m.createdAt),
  updatedAt: iso(m.updatedAt),
});

const toSubscription = (s: SubscriptionRow): SubscriptionRecord => ({
  id: s.id,
  userId: s.userId,
  tier: s.tier as SubscriptionTier,
  status: s.status as SubscriptionStatus,
  dailyMessageLimit: s.dailyMessageLimit,
  voiceMinutesAllocated: s.voiceMinutesAllocated,
  currentPeriodEnd: s.currentPeriodEnd ? iso(s.currentPeriodEnd) : undefined,
});

const toReport = (r: ReportRow): SafetyReport => ({
  id: r.id,
  userId: r.userId,
  conversationId: r.conversationId ?? undefined,
  messageId: r.messageId ?? undefined,
  reason: r.reason,
  details: r.details ?? undefined,
  status: r.status as SafetyReport['status'],
  createdAt: iso(r.createdAt),
});

const isNotFound = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025';

export class PrismaRepository implements Repository {
  readonly kind = 'postgres' as const;

  constructor(private readonly prisma: PrismaClient) {}

  async createUser(user: UserProfile, passwordHash?: string) {
    const row = await this.prisma.user.create({
      data: {
        id: user.id,
        email: user.email,
        passwordHash,
        displayName: user.displayName,
        preferredLanguage: user.preferredLanguage,
        isAdultVerified: user.isAdultVerified,
        aiDisclosureAccepted: user.aiDisclosureAccepted,
        memoryPaused: user.memoryPaused,
        notificationsEnabled: user.notificationsEnabled,
        selectedCharacterId: user.selectedCharacterId,
        readingArchetype: user.readingArchetype,
        onboardingCompleted: user.onboardingCompleted,
        companionName: user.companionName,
        voiceId: user.voiceId,
        accessoryId: user.accessoryId,
        spiritColor: user.spiritColor,
        placedProps: user.placedProps
          ? (user.placedProps as unknown as Prisma.InputJsonValue)
          : undefined,
        planItems: user.planItems
          ? (user.planItems as unknown as Prisma.InputJsonValue)
          : undefined,
        storyChapter: user.storyChapter ?? 0,
        storyLastDay: user.storyLastDay,
        checkinHour: user.checkinHour,
        createdAt: new Date(user.createdAt),
      },
    });
    return toUser(row);
  }

  async getUser(id: string) {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toUser(row) : null;
  }

  async getUserByEmail(email: string) {
    const row = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    return row ? { user: toUser(row), passwordHash: row.passwordHash ?? undefined } : null;
  }

  async setUserCredentials(userId: string, email: string, passwordHash: string) {
    try {
      const row = await this.prisma.user.update({
        where: { id: userId },
        data: { email: email.trim().toLowerCase(), passwordHash },
      });
      return toUser(row);
    } catch (err) {
      if (isNotFound(err)) return null;
      throw err;
    }
  }

  async updateUser(id: string, patch: UserPatch) {
    try {
      const { placedProps, planItems, ...rest } = patch;
      return toUser(
        await this.prisma.user.update({
          where: { id },
          data: {
            ...rest,
            ...(placedProps !== undefined
              ? { placedProps: placedProps as unknown as Prisma.InputJsonValue }
              : {}),
            ...(planItems !== undefined
              ? { planItems: planItems as unknown as Prisma.InputJsonValue }
              : {}),
          },
        }),
      );
    } catch (err) {
      if (isNotFound(err)) return null;
      throw err;
    }
  }

  async listUsers(limit: number) {
    const rows = await this.prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
    return rows.map(toUser);
  }

  async getSubscription(userId: string) {
    const row = await this.prisma.subscription.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return row ? toSubscription(row) : null;
  }

  async saveSubscription(sub: SubscriptionRecord) {
    const data = {
      tier: sub.tier,
      status: sub.status,
      dailyMessageLimit: sub.dailyMessageLimit,
      voiceMinutesAllocated: sub.voiceMinutesAllocated,
      currentPeriodEnd: sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd) : null,
    };
    const row = await this.prisma.subscription.upsert({
      where: { id: sub.id },
      update: data,
      create: { id: sub.id, userId: sub.userId, ...data },
    });
    return toSubscription(row);
  }

  async listConversations(userId: string) {
    const rows = await this.prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(toConversation);
  }

  async getConversation(id: string) {
    const row = await this.prisma.conversation.findUnique({ where: { id } });
    return row ? toConversation(row) : null;
  }

  async createConversation(conversation: Conversation, firstMessages: ChatMessage[]) {
    await this.prisma.conversation.create({
      data: {
        id: conversation.id,
        userId: conversation.userId,
        characterId: conversation.characterId,
        title: conversation.title,
        language: conversation.language,
        createdAt: new Date(conversation.createdAt),
        messages: {
          create: firstMessages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            imageDataUrl: m.imageDataUrl,
            createdAt: new Date(m.createdAt),
          })),
        },
      },
    });
  }

  async appendMessages(conversationId: string, messages: ChatMessage[], updatedAt: string) {
    await this.prisma.$transaction([
      this.prisma.message.createMany({
        data: messages.map((m) => ({
          id: m.id,
          conversationId,
          role: m.role,
          content: m.content,
          imageDataUrl: m.imageDataUrl,
          createdAt: new Date(m.createdAt),
        })),
      }),
      this.prisma.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date(updatedAt) },
      }),
    ]);
  }

  async listMessages(conversationId: string, limit?: number) {
    // A user message is always stamped before its reply; id only keeps the order stable.
    const rows = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
    return rows.reverse().map(toMessage);
  }

  async countUserMessagesSince(userId: string, sinceIso: string) {
    return this.prisma.message.count({
      where: {
        role: 'user',
        createdAt: { gte: new Date(sinceIso) },
        conversation: { userId },
      },
    });
  }

  async listMemories(userId: string, characterId?: string) {
    const rows = await this.prisma.memoryRecord.findMany({
      where: { userId, ...(characterId ? { characterId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toMemory);
  }

  async getMemory(id: string) {
    const row = await this.prisma.memoryRecord.findUnique({ where: { id } });
    return row ? toMemory(row) : null;
  }

  async createMemories(memories: MemoryRecord[]) {
    if (memories.length === 0) return;
    await this.prisma.memoryRecord.createMany({
      data: memories.map((m) => ({
        id: m.id,
        userId: m.userId,
        characterId: m.characterId,
        category: m.category,
        content: m.content,
        sourceMessageId: m.sourceMessageId,
        isActive: m.isActive,
        createdAt: new Date(m.createdAt),
      })),
    });
  }

  async updateMemory(id: string, patch: MemoryPatch) {
    try {
      return toMemory(await this.prisma.memoryRecord.update({ where: { id }, data: patch }));
    } catch (err) {
      if (isNotFound(err)) return null;
      throw err;
    }
  }

  async deleteMemory(id: string) {
    await this.prisma.memoryRecord.deleteMany({ where: { id } });
  }

  async getProfileSummary(userId: string) {
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { profileSummary: true, profileUpdatedAt: true },
    });
    if (!row?.profileSummary || !row.profileUpdatedAt) return null;
    return { summary: row.profileSummary, updatedAt: iso(row.profileUpdatedAt) };
  }

  async setProfileSummary(userId: string, summary: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { profileSummary: summary, profileUpdatedAt: new Date() },
    });
  }

  async createJournalEntry(entry: JournalEntry) {
    const row = await this.prisma.journalEntry.create({
      data: {
        id: entry.id,
        userId: entry.userId,
        conversationId: entry.conversationId,
        content: entry.content,
        createdAt: new Date(entry.createdAt),
      },
    });
    return toJournal(row);
  }

  async listJournalEntries(userId: string, limit: number) {
    const rows = await this.prisma.journalEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(toJournal);
  }

  async countJournalEntries(userId: string) {
    return this.prisma.journalEntry.count({ where: { userId } });
  }

  async getDailyMoment(userId: string, day: string) {
    const row = await this.prisma.dailyMoment.findUnique({ where: { userId_day: { userId, day } } });
    return row ? { day: row.day, line: row.line, activity: row.activity } : null;
  }

  async saveDailyMoment(userId: string, moment: DailyMoment) {
    const row = await this.prisma.dailyMoment.upsert({
      where: { userId_day: { userId, day: moment.day } },
      update: {},
      create: { userId, day: moment.day, line: moment.line, activity: moment.activity },
    });
    return { day: row.day, line: row.line, activity: row.activity };
  }

  async countDailyMoments(userId: string) {
    return this.prisma.dailyMoment.count({ where: { userId } });
  }

  async listDailyMomentsSince(userId: string, sinceDay: string) {
    const rows = await this.prisma.dailyMoment.findMany({
      where: { userId, day: { gte: sinceDay } },
      orderBy: { day: 'asc' },
    });
    return rows.map((row) => ({ day: row.day, line: row.line, activity: row.activity }));
  }

  async createReport(report: SafetyReport) {
    await this.prisma.report.create({
      data: {
        id: report.id,
        userId: report.userId,
        conversationId: report.conversationId,
        messageId: report.messageId,
        reason: report.reason,
        details: report.details,
        status: report.status,
        createdAt: new Date(report.createdAt),
      },
    });
  }

  async listReports(limit: number) {
    const rows = await this.prisma.report.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
    return rows.map(toReport);
  }

  async updateReportStatus(id: string, status: SafetyReport['status']) {
    try {
      return toReport(await this.prisma.report.update({ where: { id }, data: { status } }));
    } catch (err) {
      if (isNotFound(err)) return null;
      throw err;
    }
  }

  async logEvent(event: Omit<AnalyticsItem, 'id' | 'createdAt'>) {
    await this.prisma.analyticsEvent.create({
      data: {
        userId: event.userId,
        eventName: event.eventName,
        metadata: event.metadata as Prisma.InputJsonValue | undefined,
      },
    });
  }

  async countEventsSince(userId: string, eventName: string, sinceIso: string) {
    return this.prisma.analyticsEvent.count({
      where: { userId, eventName, createdAt: { gte: new Date(sinceIso) } },
    });
  }

  async recentEvents(limit: number) {
    const rows = await this.prisma.analyticsEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId ?? undefined,
      eventName: r.eventName,
      metadata: (r.metadata as Record<string, unknown> | null) ?? undefined,
      createdAt: iso(r.createdAt),
    }));
  }

  async summary(): Promise<AnalyticsSummary> {
    const [totalUsers, activeConversations, totalMessages, totalMemories, openReports, premium] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.conversation.count(),
        this.prisma.message.count(),
        this.prisma.memoryRecord.count(),
        this.prisma.report.count({ where: { status: 'open' } }),
        this.prisma.subscription.findMany({
          where: { tier: { not: 'free' }, status: 'active' },
          distinct: ['userId'],
          select: { userId: true },
        }),
      ]);
    return {
      totalUsers,
      activeConversations,
      totalMessages,
      totalMemories,
      openReports,
      premiumUsers: premium.length,
    };
  }
}
