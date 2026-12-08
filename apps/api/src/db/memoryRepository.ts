import type {
  AnalyticsSummary,
  ChatMessage,
  Conversation,
  DailyMoment,
  JournalEntry,
  MemoryRecord,
  SafetyReport,
  SubscriptionRecord,
  UserProfile,
} from '@kac/shared';
import { newId } from './ids.js';
import type { AnalyticsItem, MemoryPatch, Repository, UserPatch } from './repository.js';

const byNewest = <T extends { createdAt: string }>(a: T, b: T) =>
  b.createdAt.localeCompare(a.createdAt);

/** In-process storage for local development. Everything is lost on restart. */
export class MemoryRepository implements Repository {
  readonly kind = 'memory' as const;

  private users = new Map<string, UserProfile>();
  private conversations = new Map<string, Conversation>();
  private messages = new Map<string, ChatMessage[]>();
  private memories = new Map<string, MemoryRecord>();
  private subscriptions = new Map<string, SubscriptionRecord>();
  private reports = new Map<string, SafetyReport>();
  private analytics: AnalyticsItem[] = [];
  private profiles = new Map<string, { summary: string; updatedAt: string }>();
  private journal: JournalEntry[] = [];
  private daily = new Map<string, DailyMoment>();

  async createUser(user: UserProfile) {
    this.users.set(user.id, user);
    return user;
  }

  async getUser(id: string) {
    return this.users.get(id) ?? null;
  }

  async updateUser(id: string, patch: UserPatch) {
    const user = this.users.get(id);
    if (!user) return null;
    const { companionName, ...rest } = patch;
    const updated: UserProfile = { ...user, ...rest };
    if (companionName !== undefined) updated.companionName = companionName ?? undefined;
    this.users.set(id, updated);
    return updated;
  }

  async listUsers(limit: number) {
    return Array.from(this.users.values()).sort(byNewest).slice(0, limit);
  }

  async getSubscription(userId: string) {
    return this.subscriptions.get(userId) ?? null;
  }

  async saveSubscription(sub: SubscriptionRecord) {
    this.subscriptions.set(sub.userId, sub);
    return sub;
  }

  async listConversations(userId: string) {
    return Array.from(this.conversations.values())
      .filter((c) => c.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getConversation(id: string) {
    return this.conversations.get(id) ?? null;
  }

  async createConversation(conversation: Conversation, firstMessages: ChatMessage[]) {
    this.conversations.set(conversation.id, conversation);
    this.messages.set(conversation.id, [...firstMessages]);
  }

  async appendMessages(conversationId: string, messages: ChatMessage[], updatedAt: string) {
    const list = this.messages.get(conversationId) ?? [];
    this.messages.set(conversationId, [...list, ...messages]);
    const conv = this.conversations.get(conversationId);
    if (conv) this.conversations.set(conversationId, { ...conv, updatedAt });
  }

  async listMessages(conversationId: string, limit?: number) {
    const list = this.messages.get(conversationId) ?? [];
    return limit ? list.slice(-limit) : [...list];
  }

  async listMemories(userId: string, characterId?: string) {
    return Array.from(this.memories.values())
      .filter((m) => m.userId === userId && (!characterId || m.characterId === characterId))
      .sort(byNewest);
  }

  async getMemory(id: string) {
    return this.memories.get(id) ?? null;
  }

  async createMemories(memories: MemoryRecord[]) {
    for (const m of memories) this.memories.set(m.id, m);
  }

  async updateMemory(id: string, patch: MemoryPatch) {
    const existing = this.memories.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    this.memories.set(id, updated);
    return updated;
  }

  async deleteMemory(id: string) {
    this.memories.delete(id);
  }

  async getProfileSummary(userId: string) {
    return this.profiles.get(userId) ?? null;
  }

  async setProfileSummary(userId: string, summary: string) {
    this.profiles.set(userId, { summary, updatedAt: new Date().toISOString() });
  }

  async createJournalEntry(entry: JournalEntry) {
    this.journal.push(entry);
    return entry;
  }

  async listJournalEntries(userId: string, limit: number) {
    return this.journal.filter((j) => j.userId === userId).sort(byNewest).slice(0, limit);
  }

  async countJournalEntries(userId: string) {
    return this.journal.filter((j) => j.userId === userId).length;
  }

  async getDailyMoment(userId: string, day: string) {
    return this.daily.get(`${userId}:${day}`) ?? null;
  }

  async saveDailyMoment(userId: string, moment: DailyMoment) {
    const key = `${userId}:${moment.day}`;
    const existing = this.daily.get(key);
    if (existing) return existing;
    this.daily.set(key, moment);
    return moment;
  }

  async countDailyMoments(userId: string) {
    let n = 0;
    for (const key of this.daily.keys()) if (key.startsWith(`${userId}:`)) n++;
    return n;
  }

  async createReport(report: SafetyReport) {
    this.reports.set(report.id, report);
  }

  async listReports(limit: number) {
    return Array.from(this.reports.values()).sort(byNewest).slice(0, limit);
  }

  async updateReportStatus(id: string, status: SafetyReport['status']) {
    const existing = this.reports.get(id);
    if (!existing) return null;
    const updated = { ...existing, status };
    this.reports.set(id, updated);
    return updated;
  }

  async logEvent(event: Omit<AnalyticsItem, 'id' | 'createdAt'>) {
    this.analytics.push({ ...event, id: newId('evt'), createdAt: new Date().toISOString() });
    if (this.analytics.length > 1000) this.analytics.splice(0, this.analytics.length - 1000);
  }

  async recentEvents(limit: number) {
    return this.analytics.slice(-limit).reverse();
  }

  async summary(): Promise<AnalyticsSummary> {
    let totalMessages = 0;
    for (const list of this.messages.values()) totalMessages += list.length;
    return {
      totalUsers: this.users.size,
      activeConversations: this.conversations.size,
      totalMessages,
      totalMemories: this.memories.size,
      openReports: Array.from(this.reports.values()).filter((r) => r.status === 'open').length,
      premiumUsers: Array.from(this.subscriptions.values()).filter(
        (s) => s.tier !== 'free' && s.status === 'active',
      ).length,
    };
  }
}
