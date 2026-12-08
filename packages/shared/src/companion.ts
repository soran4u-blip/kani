import { COMPANION } from './characters.js';
import type {
  CompanionStory,
  DailyQuest,
  DailyQuestId,
  LocalizedText,
  MemoryRecord,
  PlacedValleyProp,
  PlanCategory,
  PlanItem,
  RitualId,
  SpiritAccessoryId,
  SpiritColorId,
  SupportedLanguage,
  UserProfile,
  ValleyPropId,
  VibeCardSnapshot,
  VibeCompareResult,
  VibeDimension,
  VibeDimensionId,
} from './types.js';

export type {
  CompanionStory,
  DailyQuest,
  DailyQuestId,
  PlacedValleyProp,
  PlanCategory,
  PlanItem,
  RitualId,
  SpiritAccessoryId,
  SpiritColorId,
  ValleyPropId,
  VibeCardSnapshot,
  VibeCompareResult,
  VibeDimension,
  VibeDimensionId,
};

// ---------------------------------------------------------------------------
// Personal touches: the companion's name, its voice, and the decorations the
// user earns in the valley. Sorani text here still needs a native review.
// ---------------------------------------------------------------------------

export const MAX_COMPANION_NAME_LENGTH = 24;

/** The name to show for the user's companion: theirs if they chose one. */
export function companionNameFor(
  user: Pick<UserProfile, 'companionName'> | null | undefined,
  language: SupportedLanguage,
): string {
  return user?.companionName?.trim() || COMPANION.name[language];
}

/** Trims a chosen name; returns null when it is empty or too long. */
export function normalizeCompanionName(name: string): string | null {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  if (!trimmed || trimmed.length > MAX_COMPANION_NAME_LENGTH) return null;
  return trimmed;
}

export interface VoiceOption {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  /** Hints for providers that shape a base voice (1 = neutral). */
  pitch: number;
  rate: number;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: 'warm',
    name: { ckb: 'گەرم', en: 'Warm' },
    description: { ckb: 'نەرم و ئارام', en: 'Soft and calm' },
    pitch: 1,
    rate: 0.95,
  },
  {
    id: 'bright',
    name: { ckb: 'ڕووناک', en: 'Bright' },
    description: { ckb: 'سووک و گاڵتەئامێز', en: 'Light and playful' },
    pitch: 1.2,
    rate: 1.05,
  },
  {
    id: 'deep',
    name: { ckb: 'قووڵ', en: 'Deep' },
    description: { ckb: 'هێواش و جێگیر', en: 'Slow and grounded' },
    pitch: 0.85,
    rate: 0.9,
  },
];

export const DEFAULT_VOICE_ID = 'warm';

export function voiceOptionFor(id: string | undefined): VoiceOption {
  return VOICE_OPTIONS.find((v) => v.id === id) ?? VOICE_OPTIONS[0];
}

// --- Earned decorations ------------------------------------------------------

/** What the user has done, counted by the API. */
export interface ValleyStats {
  journalEntries: number;
  /** Days on which the user opened the valley. */
  visitDays: number;
  goals: number;
  memories: number;
}

export type DecorationId = 'bench' | 'kite' | 'well' | 'swing' | 'beehive' | 'bunting';

export interface DecorationRule {
  id: DecorationId;
  name: LocalizedText;
  /** How it is earned, shown when the user taps it or looks at what is next. */
  howEarned: LocalizedText;
  /** Which stat counts towards it, and how many are needed. */
  stat: keyof ValleyStats;
  needed: number;
}

export const DECORATION_RULES: DecorationRule[] = [
  {
    id: 'bench',
    name: { ckb: 'کورسیی درێژ', en: 'A bench' },
    howEarned: { ckb: 'نووسینی یەکەم تێبینی لە ڕۆژنووسەکەت', en: 'Writing your first journal entry' },
    stat: 'journalEntries',
    needed: 1,
  },
  {
    id: 'kite',
    name: { ckb: 'کۆلارە', en: 'A kite' },
    howEarned: { ckb: 'سەردانکردنی دۆڵەکە لە سێ ڕۆژی جیاوازدا', en: 'Visiting the valley on 3 different days' },
    stat: 'visitDays',
    needed: 3,
  },
  {
    id: 'well',
    name: { ckb: 'بیری ئاو', en: 'A well' },
    howEarned: { ckb: 'باسکردنی سێ ئامانجی خۆت', en: 'Sharing 3 of your goals' },
    stat: 'goals',
    needed: 3,
  },
  {
    id: 'swing',
    name: { ckb: 'جۆلانە', en: 'A swing' },
    howEarned: { ckb: 'نووسینی پێنج تێبینی لە ڕۆژنووسەکەت', en: 'Writing 5 journal entries' },
    stat: 'journalEntries',
    needed: 5,
  },
  {
    id: 'bunting',
    name: { ckb: 'ڕیزە ئاڵا', en: 'Bunting' },
    howEarned: { ckb: 'سەردانکردنی دۆڵەکە لە حەوت ڕۆژی جیاوازدا', en: 'Visiting the valley on 7 different days' },
    stat: 'visitDays',
    needed: 7,
  },
  {
    id: 'beehive',
    name: { ckb: 'کەندووی هەنگ', en: 'A beehive' },
    howEarned: { ckb: 'کۆکردنەوەی پازدە یادەوەری لە دەفتەرەکەدا', en: 'Gathering 15 memories in your notebook' },
    stat: 'memories',
    needed: 15,
  },
];

/** Decorations the user has earned so far. */
export function earnedDecorations(stats: ValleyStats): DecorationId[] {
  return DECORATION_RULES.filter((r) => stats[r.stat] >= r.needed).map((r) => r.id);
}

/** The closest decoration not yet earned, with progress, or null when all are earned. */
export function nextDecoration(stats: ValleyStats): { rule: DecorationRule; have: number } | null {
  const pending = DECORATION_RULES.filter((r) => stats[r.stat] < r.needed).map((rule) => ({
    rule,
    have: stats[rule.stat],
    left: rule.needed - stats[rule.stat],
  }));
  if (!pending.length) return null;
  pending.sort((a, b) => a.left - b.left);
  return { rule: pending[0].rule, have: pending[0].have };
}

// --- Daily moment fallbacks ----------------------------------------------------

/** Used when no AI model is available, picked by day so it changes daily. */
export const DAILY_FALLBACKS: Array<{ line: LocalizedText; activity: LocalizedText }> = [
  {
    line: { ckb: 'هەنگاوی بچووکیش هەر هەنگاوە.', en: 'A small step is still a step.' },
    activity: { ckb: 'سێ سەرکەوتنی بچووکی ئەمڕۆ', en: 'Three small wins from today' },
  },
  {
    line: { ckb: 'ئەمڕۆ ڕێگە بە خۆت بدە پشوو بدەیت.', en: 'Today, let yourself rest a little.' },
    activity: { ckb: 'شتێک کە ئەمڕۆ پێی دڵخۆش بوویت', en: 'One thing that made you smile today' },
  },
  {
    line: { ckb: 'چیاکان هێواش گەورە دەبن، تۆش هەروا.', en: 'Mountains grow slowly, and so do you.' },
    activity: { ckb: 'کەسێک کە دەتەوێت سوپاسی بکەیت', en: 'Someone you would like to thank' },
  },
  {
    line: { ckb: 'هەناسەیەکی قووڵ، پاشان دەست پێ بکە.', en: 'One deep breath, then begin.' },
    activity: { ckb: 'یەک کار کە سبەی دەتەوێت بیکەیت', en: 'One thing you want to do tomorrow' },
  },
  {
    line: { ckb: 'تۆ لەوە بەهێزتریت کە وا دەزانیت.', en: 'You are stronger than you think.' },
    activity: { ckb: 'کاتێک کە شانازیت بە خۆتەوە کرد', en: 'A time you were proud of yourself' },
  },
  {
    line: { ckb: 'پیاسەیەکی کورت مێشک ساف دەکاتەوە.', en: 'A short walk clears the mind.' },
    activity: { ckb: 'شوێنێک کە هەست بە ئارامی تێیدا دەکەیت', en: 'A place where you feel calm' },
  },
  {
    line: { ckb: 'گوێ لە دڵت بگرە، ئەویش قسەی هەیە.', en: 'Listen to your heart; it has things to say.' },
    activity: { ckb: 'شتێک کە ئەم هەفتەیە فێری بوویت', en: 'Something you learned this week' },
  },
];

/** Stable index for a YYYY-MM-DD day. */
export function dailyFallbackFor(day: string, language: SupportedLanguage) {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pick = DAILY_FALLBACKS[h % DAILY_FALLBACKS.length];
  return { day, line: pick.line[language], activity: pick.activity[language] };
}

export interface SpiritAccessory {
  id: SpiritAccessoryId;
  name: LocalizedText;
  howUnlocked: LocalizedText;
  stat?: keyof ValleyStats;
  needed?: number;
}

export const SPIRIT_ACCESSORIES: SpiritAccessory[] = [
  {
    id: 'none',
    name: { ckb: 'سادە', en: 'Natural' },
    howUnlocked: { ckb: 'لە سەرەتاوە کراوەتەوە', en: 'Unlocked from the start' },
  },
  {
    id: 'blossom_crown',
    name: { ckb: 'تاجی گوڵ', en: 'Blossom Crown' },
    howUnlocked: { ckb: 'سێ یادەوەری لە دەفتەرەکەدا', en: '3 memories in your notebook' },
    stat: 'memories',
    needed: 3,
  },
  {
    id: 'tea_scarf',
    name: { ckb: 'ملپێچی گەرم', en: 'Warm Scarf' },
    howUnlocked: { ckb: 'نووسینی یەکەم تێبینی لە ڕۆژنووسەکەت', en: 'Writing your first journal entry' },
    stat: 'journalEntries',
    needed: 1,
  },
  {
    id: 'lantern_charm',
    name: { ckb: 'چرای گەشاوە', en: 'Lantern Charm' },
    howUnlocked: { ckb: 'سەردانکردنی دۆڵەکە لە سێ ڕۆژی جیاوازدا', en: 'Visiting the valley on 3 different days' },
    stat: 'visitDays',
    needed: 3,
  },
  {
    id: 'gold_sprout',
    name: { ckb: 'چەکەرەی زێڕین', en: 'Golden Sprout' },
    howUnlocked: { ckb: 'باسکردنی دوو ئامانجی خۆت', en: 'Sharing 2 of your goals' },
    stat: 'goals',
    needed: 2,
  },
];

export function unlockedAccessories(stats: ValleyStats): SpiritAccessoryId[] {
  return SPIRIT_ACCESSORIES.filter(
    (a) => !a.stat || stats[a.stat] >= (a.needed ?? 0),
  ).map((a) => a.id);
}

// --- Spirit Color Variants & Custom Valley Props (the Style shop) ---------

export interface SpiritColorOption {
  id: SpiritColorId;
  name: LocalizedText;
  body: string;
  bodyShadow: string;
  head: string;
  mantle: string;
  energyCost: number;
}

export const SPIRIT_COLORS: SpiritColorOption[] = [
  {
    id: 'sage',
    name: { ckb: 'سەوزی چیا', en: 'Zagros Sage' },
    body: '#A6C8AF',
    bodyShadow: '#7BA386',
    head: '#C5DCC9',
    mantle: '#6E9A7A',
    energyCost: 0,
  },
  {
    id: 'sky',
    name: { ckb: 'ئاسمانی ساف', en: 'Spring Mist' },
    body: '#95BED4',
    bodyShadow: '#6A93AC',
    head: '#BED9E8',
    mantle: '#527E9B',
    energyCost: 20,
  },
  {
    id: 'amber',
    name: { ckb: 'زێڕینی خۆر', en: 'Sunstone Gold' },
    body: '#DFBD7C',
    bodyShadow: '#B59050',
    head: '#F0D7A6',
    mantle: '#9E7339',
    energyCost: 30,
  },
  {
    id: 'rose',
    name: { ckb: 'گوڵی هەنار', en: 'Pomegranate Rose' },
    body: '#D99FA3',
    bodyShadow: '#AD7176',
    head: '#EDC2C6',
    mantle: '#9B5860',
    energyCost: 45,
  },
  {
    id: 'lavender',
    name: { ckb: 'شەفەقی ئێوارە', en: 'Dusk Violet' },
    body: '#B4A9D8',
    bodyShadow: '#8579AD',
    head: '#D2CBEB',
    mantle: '#6B5E99',
    energyCost: 60,
  },
];

export function spiritColorFor(id?: SpiritColorId | string | null): SpiritColorOption {
  return SPIRIT_COLORS.find((c) => c.id === id) ?? SPIRIT_COLORS[0];
}

export interface ValleyPropRule {
  id: ValleyPropId;
  name: LocalizedText;
  energyCost: number;
  defaultSlot: number;
}

export const VALLEY_PROPS: ValleyPropRule[] = [
  {
    id: 'flower_ring',
    name: { ckb: 'بازنەی گوڵە کێوی', en: 'Wildflower Ring' },
    energyCost: 15,
    defaultSlot: 0,
  },
  {
    id: 'samovar',
    name: { ckb: 'سەماوەری چا', en: 'Brass Samovar' },
    energyCost: 25,
    defaultSlot: 1,
  },
  {
    id: 'campfire',
    name: { ckb: 'ئاگردانی گەرم', en: 'Warm Campfire' },
    energyCost: 40,
    defaultSlot: 2,
  },
  {
    id: 'pine_grove',
    name: { ckb: 'داری کاژ', en: 'Twin Pines' },
    energyCost: 55,
    defaultSlot: 3,
  },
  {
    id: 'stone_arch',
    name: { ckb: 'کەڵەکەبەرد', en: 'Mountain Cairn' },
    energyCost: 75,
    defaultSlot: 4,
  },
];

export const VALLEY_PROP_SLOTS: Array<[number, number]> = [
  [-1.65, 2.35],
  [1.65, 2.2],
  [-2.35, 0.75],
  [2.55, 0.55],
  [0.0, 3.2],
];

export const KURDISH_PROVERBS: Array<{ text: LocalizedText; prompt: LocalizedText }> = [
  {
    text: {
      ckb: 'چیا بە چیا ناگات، بەڵام مرۆڤ بە مرۆڤ دەگات.',
      en: 'Mountains never meet, yet people always find their way to one another.',
    },
    prompt: {
      ckb: 'کێ هەیە کە ئەمڕۆ بیرت لای بووە؟',
      en: 'Who crossed your mind today?',
    },
  },
  {
    text: {
      ckb: 'دڵۆپ دڵۆپ دەبێت بە گۆم.',
      en: 'Drop by drop, a quiet spring becomes a lake.',
    },
    prompt: {
      ckb: 'چ هەنگاوێکی بچووک ئەم هەفتەیە شانازی پێوە دەکەیت؟',
      en: 'What small step are you quietly proud of this week?',
    },
  },
  {
    text: {
      ckb: 'هەموو زستانێک بەرەو نەورۆز دەڕوات.',
      en: 'Every winter walks patiently toward Newroz.',
    },
    prompt: {
      ckb: 'چ چاوەڕوانییەکی خۆش دڵت گەرم دەکاتەوە؟',
      en: 'What upcoming moment warms your heart right now?',
    },
  },
  {
    text: {
      ckb: 'چای گەرم لەگەڵ قسەی خۆشدا تام دەدات.',
      en: 'Warm tea tastes sweetest beside gentle conversation.',
    },
    prompt: {
      ckb: 'ئەمڕۆ چی کەمێک پشووی پێدایت؟',
      en: 'What brought you a quiet pause today?',
    },
  },
  {
    text: {
      ckb: 'ڕێگای دوور بە هەنگاوێکی ئارام دەبڕدرێت.',
      en: 'A distant mountain path is crossed one steady step at a time.',
    },
    prompt: {
      ckb: 'ئێستا پێویستت بە چ جۆرە ئارامییەکە؟',
      en: 'What kind of calm do you need most right now?',
    },
  },
];

export const PROP_REACTIONS: Record<ValleyPropId, LocalizedText> = {
  flower_ring: { ckb: 'گوڵە کێوییەکان بۆنی بەهاریان هێنا.', en: 'Wildflowers swirl with spring scent.' },
  samovar: { ckb: 'سەماوەرەکە چایەکی گەرمی ئامادە کرد.', en: 'The brass samovar puffs warm tea steam.' },
  campfire: { ckb: 'ئاگردانەکە گەشایەوە و گەرمی بڵاوکردەوە.', en: 'Warm embers crackle brighter in the dusk.' },
  pine_grove: { ckb: 'دارە کاژەکان بە بای چیا دەلەرنەوە.', en: 'Twin pines sway in the mountain breeze.' },
  stone_arch: { ckb: 'بەردەکان یادگاری ڕێگاکەت دەپارێزن.', en: 'The cairn hums quietly with steady strength.' },
};

export const SPIRIT_TAP_LINES: LocalizedText[] = [
  { ckb: 'سڵاو! لە دۆڵەکەتدا لێرەم لەگەڵت.', en: 'Hello! Right here with you in our valley.' },
  { ckb: 'بای چیا ئەمڕۆ زۆر نەرمە.', en: 'The mountain breeze feels gentle today.' },
  { ckb: 'ئامادەم گوێ لە دڵت بگرم، هەر کاتێک بتەوێت.', en: 'Ready to listen whenever you want to talk.' },
];

/** Sunstone energy earned from tending your valley across visits, memories, goals, and journals. */
export function valleyEnergyFor(stats: ValleyStats): number {
  return (
    25 +
    stats.memories * 10 +
    stats.journalEntries * 20 +
    stats.visitDays * 15 +
    stats.goals * 15
  );
}

export const DAILY_QUEST_COPY: Record<
  DailyQuestId,
  { title: LocalizedText; reward: number }
> = {
  talk: {
    title: { ckb: 'لەگەڵ {name} قسە بکە یان پەیوەندی بکە', en: 'Say hello or call {name}' },
    reward: 10,
  },
  ritual: {
    title: { ckb: 'چالاکییەکی ڕۆژانە تەواو بکە', en: 'Complete a daily ritual' },
    reward: 10,
  },
  memory: {
    title: { ckb: 'یادەوەرییەک بچێنە یان وێنەیەک بنێرە', en: 'Plant a memory or share a photo' },
    reward: 10,
  },
};

/** A quest's title in the user's language, with their companion's name filled in. */
export function dailyQuestTitle(id: DailyQuestId, language: SupportedLanguage, companionName: string): string {
  return DAILY_QUEST_COPY[id].title[language].replace('{name}', companionName);
}

export function vitalityForQuests(quests: DailyQuest[] | undefined): number {
  if (!quests || quests.length === 0) return 0;
  const done = quests.filter((q) => q.completed).length;
  return Math.min(1, done / quests.length);
}

// --- Personality Vibe Dimensions & Zagros Micro-Stories ---------------------

export const VIBE_DIMENSION_META: Record<
  VibeDimensionId,
  { label: LocalizedText; emoji: string; color: string }
> = {
  spark: { label: { ckb: 'گەشبینی', en: 'Spark' }, emoji: '✨', color: '#DFB158' },
  calm: { label: { ckb: 'ئارامی', en: 'Calm' }, emoji: '🍃', color: '#5D9C7E' },
  roots: { label: { ckb: 'ڕەگ و یاد', en: 'Roots' }, emoji: '🌿', color: '#2B6655' },
  curiosity: { label: { ckb: 'کونجکاوی', en: 'Wonder' }, emoji: '🧭', color: '#4E82A8' },
  drive: { label: { ckb: 'هەوڵدان', en: 'Drive' }, emoji: '⛰️', color: '#C2744F' },
};

export function computeVibeDimensions(params: {
  archetype?: string;
  stats: ValleyStats;
  memories: MemoryRecord[];
  planItems?: PlanItem[];
}): VibeDimension[] {
  const { archetype, stats, memories, planItems = [] } = params;
  const active = memories.filter((m) => m.isActive);
  const donePlans = planItems.filter((p) => p.done).length;
  const prefCount = active.filter((m) => m.category === 'preference').length;
  const lifeCount = active.filter((m) => m.category === 'life_event').length;
  const patternCount = active.filter((m) => m.category === 'pattern' || m.category === 'note').length;

  const base: Record<VibeDimensionId, number> = {
    spark: 52 + (archetype === 'listener' ? 16 : 0) + stats.journalEntries * 6 + stats.visitDays * 3,
    calm: 50 + (archetype === 'calm' ? 18 : 0) + stats.visitDays * 5 + prefCount * 4,
    roots: 48 + (archetype === 'listener' ? 10 : 0) + lifeCount * 7 + stats.memories * 3,
    curiosity: 50 + (archetype === 'explorer' ? 18 : 0) + patternCount * 6 + stats.journalEntries * 4,
    drive: 48 + (archetype === 'motivator' ? 18 : 0) + stats.goals * 8 + donePlans * 7,
  };

  return (Object.keys(VIBE_DIMENSION_META) as VibeDimensionId[]).map((id) => ({
    id,
    label: VIBE_DIMENSION_META[id].label,
    emoji: VIBE_DIMENSION_META[id].emoji,
    color: VIBE_DIMENSION_META[id].color,
    score: Math.max(35, Math.min(98, Math.round(base[id]))),
  }));
}

export const ZAGROS_STORIES: Array<{
  id: string;
  keepsakeEmoji: string;
  keepsakeName: LocalizedText;
  title: LocalizedText;
  body: LocalizedText;
  question: LocalizedText;
}> = [
  {
    id: 'pomegranate_stream',
    keepsakeEmoji: '🌺',
    keepsakeName: { ckb: 'گوڵی هەناری کێوی', en: 'Wild Pomegranate Blossom' },
    title: { ckb: 'هەناری کێوی لای جۆگەکە', en: 'Wild Pomegranate by the Stream' },
    body: {
      ckb: 'ئەمڕۆ {name} لە تەنیشت جۆگە شینەکەوە داری هەنارێکی کێوی دۆزییەوە کە سێ گوڵی سووری تازەی گرتبوو.',
      en: 'Today {name} found a wild pomegranate sapling beside the stream with three bright red buds opening toward the sun.',
    },
    question: {
      ckb: 'ئایا شتێکی نوێ لە دەوروبەرت هەیە کە ئەم هەفتەیە سەرنجی ڕاکێشابیت؟',
      en: 'Have you noticed any small sign of fresh growth around you this week?',
    },
  },
  {
    id: 'shepherd_bell',
    keepsakeEmoji: '🔔',
    keepsakeName: { ckb: 'زەنگۆڵەی مسی شوان', en: 'Copper Shepherd Bell' },
    title: { ckb: 'زەنگۆڵە مسییەکەی شوان', en: 'The Shepherd’s Copper Bell' },
    body: {
      ckb: '{name} لە کاتی گەڕان بە چیاکەدا زەنگۆڵەیەکی بچووکی مسی دۆزییەوە و لە سەر دیواری چایخانەکە هەڵیواسی تا خاوەنەکەی بیدۆزێتەوە.',
      en: '{name} spotted a tiny copper shepherd’s bell near the ridge and hung it by the tea house lantern so its owner can find it.',
    },
    question: {
      ckb: 'کەی دوایین جار بوو شتێکی بچووک بووە هۆی خۆشییەکی چاوەڕواننەکراو بۆت؟',
      en: 'When did a tiny unexpected moment last brighten your day?',
    },
  },
  {
    id: 'cedar_tea',
    keepsakeEmoji: '🫖',
    keepsakeName: { ckb: 'قۆری چای هێل', en: 'Cardamom Tea Pot' },
    title: { ckb: 'چای دارستان پێش باران', en: 'Cedar Tea Before the Rain' },
    body: {
      ckb: 'هەورەکان سەر لوتکەی چیاکەیان گرتووە و {name} چایەکی گەرمی بە هێل لێناوە تا پێکەوە گوێ لە دەنگی باران بگرن.',
      en: 'Soft rain clouds gathered over the peaks, so {name} brewed warm cardamom tea on the samovar while watching the mist roll in.',
    },
    question: {
      ckb: 'کاتێک کەشوهەوا دەگۆڕێت، حەز دەکەیت چۆن پشوو بدەیت؟',
      en: 'What is your favorite cozy way to slow down when the weather turns?',
    },
  },
  {
    id: 'firefly_tune',
    keepsakeEmoji: '✨',
    keepsakeName: { ckb: 'فانۆسی شەوچرا', en: 'Firefly Lantern' },
    title: { ckb: 'ئاوازی شەوچراکانی ئێوارە', en: 'The Fireflies’ Evening Tune' },
    body: {
      ckb: 'ئێوارەی ڕابردوو، کۆمەڵێک شەوچرا لە دەوری {name} کۆبوونەوە وەک ئەوەی چاوەڕێی چیرۆکێکی نوێ بن پێش خەوتن.',
      en: 'Last evening a ring of golden fireflies hovered near {name}’s lantern, swirling in rhythm as if waiting for a bedtime story.',
    },
    question: {
      ckb: 'چ گۆرانی یان دەنگێک ئەم دواییانە زوو دڵت ئارام دەکاتەوە؟',
      en: 'What song or sound brings you instant calm lately?',
    },
  },
  {
    id: 'warm_nan',
    keepsakeEmoji: '🌾',
    keepsakeName: { ckb: 'چەپکە گوڵی بەرەبەیان', en: 'Dawn Wildflower Bundle' },
    title: { ckb: 'بۆنی نانی گەرمی بەرەبەیان', en: 'Warm Nan at Dawn' },
    body: {
      ckb: '{name} زوو هەستا و تەنها بۆ خۆشی، گوڵە کێوییەکانی لە گۆشەی خوێندنەوەی دۆڵەکەدا ڕێکخست پێش هاتنەوەت.',
      en: '{name} woke early to arrange wildflowers around the tea patio and tidy the valley cushions before you stopped by.',
    },
    question: {
      ckb: 'یەک شتی بچووک چییە کە بەیانیانت خۆشتر دەکات؟',
      en: 'What is one small morning habit that makes your whole day feel smoother?',
    },
  },
  {
    id: 'bridge_stones',
    keepsakeEmoji: '🪨',
    keepsakeName: { ckb: 'بەردە نەخشاوەکە', en: 'Carved River Stone' },
    title: { ckb: 'نەخشی سەر پردە تەختەییەکە', en: 'Carvings by the Wooden Bridge' },
    body: {
      ckb: '{name} بە وردی سەیری نەخشە کۆنەکانی سەر بەردی لای پردەکەی کرد و بیری لەوە کردەوە چەند مرۆڤ پێش ئێمە پێیدا تێپەڕیون.',
      en: '{name} traced the mossy river stones under the wooden bridge, wondering about every traveler who paused there to rest.',
    },
    question: {
      ckb: 'کام یادگاریی خۆشت حەز دەکەیت هەمیشە لەگەڵتدا بمێنێتەوە؟',
      en: 'Which personal memory or lesson do you most want to carry forward?',
    },
  },
];

export function storyOfDayFor(
  day: string,
  language: SupportedLanguage,
  companionName: string,
  storyChapter?: number,
): CompanionStory {
  let idx: number;
  if (typeof storyChapter === 'number' && storyChapter >= 0) {
    idx = storyChapter % ZAGROS_STORIES.length;
  } else {
    let h = 0;
    for (const ch of day) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
    idx = h % ZAGROS_STORIES.length;
  }
  const raw = ZAGROS_STORIES[idx];
  const sub = (text: string) => text.split('{name}').join(companionName);
  return {
    id: raw.id,
    title: sub(raw.title[language]),
    body: sub(raw.body[language]),
    question: sub(raw.question[language]),
    chapter: idx + 1,
    totalChapters: ZAGROS_STORIES.length,
    keepsakeEmoji: raw.keepsakeEmoji,
    keepsakeName: raw.keepsakeName[language],
    unlockedCount: Math.max(0, storyChapter ?? 0),
  };
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '');
}

function fromBase64Url(b64: string): string | null {
  try {
    const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function encodeVibeCode(snapshot: VibeCardSnapshot): string {
  const payload = {
    u: snapshot.userName.slice(0, 32),
    c: snapshot.companionName.slice(0, 24),
    a: snapshot.archetype ?? 'calm',
    s: snapshot.spiritColor,
    d: [
      snapshot.scores.spark ?? 50,
      snapshot.scores.calm ?? 50,
      snapshot.scores.roots ?? 50,
      snapshot.scores.curiosity ?? 50,
      snapshot.scores.drive ?? 50,
    ],
  };
  return `KAC1-${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeVibeCode(code: string): VibeCardSnapshot | null {
  const trimmed = code.trim();
  if (!trimmed.startsWith('KAC1-')) return null;
  const raw = fromBase64Url(trimmed.slice(5));
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as {
      u?: unknown;
      c?: unknown;
      a?: unknown;
      s?: unknown;
      d?: unknown;
    };
    if (typeof p.u !== 'string' || typeof p.c !== 'string' || !Array.isArray(p.d) || p.d.length < 5) {
      return null;
    }
    const clamp = (n: unknown) =>
      Math.max(0, Math.min(100, Math.round(typeof n === 'number' && Number.isFinite(n) ? n : 50)));
    const validColors: SpiritColorId[] = ['sage', 'sky', 'rose', 'amber', 'lavender'];
    const spiritColor: SpiritColorId =
      typeof p.s === 'string' && (validColors as string[]).includes(p.s)
        ? (p.s as SpiritColorId)
        : 'sage';
    return {
      userName: p.u.trim() || 'Friend',
      companionName: p.c.trim() || 'Hawrê',
      archetype: typeof p.a === 'string' ? p.a : undefined,
      spiritColor,
      scores: {
        spark: clamp(p.d[0]),
        calm: clamp(p.d[1]),
        roots: clamp(p.d[2]),
        curiosity: clamp(p.d[3]),
        drive: clamp(p.d[4]),
      },
    };
  } catch {
    return null;
  }
}

export function compareVibes(
  mine: VibeCardSnapshot,
  theirs: VibeCardSnapshot,
  language: SupportedLanguage,
): VibeCompareResult {
  const keys: VibeDimensionId[] = ['spark', 'calm', 'roots', 'curiosity', 'drive'];
  let totalDiff = 0;
  let strongestMatch: VibeDimensionId = 'spark';
  let bestCombined = -1;

  for (const k of keys) {
    const a = mine.scores[k] ?? 50;
    const b = theirs.scores[k] ?? 50;
    totalDiff += Math.abs(a - b);
    const closeness = 100 - Math.abs(a - b) + (a + b) * 0.25;
    if (closeness > bestCombined) {
      bestCombined = closeness;
      strongestMatch = k;
    }
  }

  const avgDiff = totalDiff / keys.length;
  const resonance = Math.max(58, Math.min(99, Math.round(98 - avgDiff * 0.72)));
  const matchLabel = VIBE_DIMENSION_META[strongestMatch].label[language];
  const summary =
    language === 'ckb'
      ? `تۆ و ${theirs.userName} بە تایبەتی لە «${matchLabel}»دا هاوئاهەنگیتان هەیە و دۆڵەکانتان وزەیەکی هاوسەنگ دەبەخشن.`
      : `You and ${theirs.userName} align most closely in ${matchLabel}, bringing balanced mountain energy together.`;

  return { resonance, friend: theirs, strongestMatch, summary };
}

// --- Screen text for these features --------------------------------------------

export const COMPANION_STRINGS = {
  nameTitle: { ckb: 'ناوێک لە هاوەڵەکەت بنێ', en: 'Give your companion a name' },
  nameSubtitle: {
    ckb: 'دەتوانیت ناوی «{name}» بهێڵیتەوە یان ناوێکی نوێی لێ بنێیت.',
    en: 'Keep the name "{name}" or choose a new one.',
  },
  namePlaceholder: { ckb: 'ناوێک بنووسە', en: 'Type a name' },
  keepName: { ckb: 'با هەر {name} بێت', en: 'Keep {name}' },
  useName: { ckb: 'ئەم ناوە هەڵبژێرە', en: 'Use this name' },
  voiceTitle: { ckb: 'دەنگێک بۆ {name} هەڵبژێرە', en: 'Choose a voice for {name}' },
  voiceSubtitle: {
    ckb: 'گوێ لە هەر دەنگێک بگرە و ئەوەی پێت خۆشە هەڵیبژێرە.',
    en: 'Listen to each voice and pick the one you like.',
  },
  voiceListen: { ckb: 'گوێگرتن', en: 'Listen' },
  voiceSample: {
    ckb: 'سڵاو، من {name}م. خۆشحاڵم کە دەتبینم.',
    en: "Hi, I'm {name}. I'm glad to see you.",
  },
  journalTitle: { ckb: 'ڕۆژنووس', en: 'Journal' },
  journalEmpty: {
    ckb: 'هێشتا هیچ تێبینییەک نییە. دوای گفتوگۆیەک، {name} دەتوانێت کورتەیەکی بۆ بنووسێت.',
    en: 'No entries yet. After a conversation, {name} can write a short note about it.',
  },
  saveToJournal: { ckb: 'پاشەکەوت لە ڕۆژنووس', en: 'Save to journal' },
  journalSaved: { ckb: 'لە ڕۆژنووسەکەتدا پاشەکەوت کرا', en: 'Saved to your journal' },
  journalWriting: { ckb: '{name} دەنووسێت...', en: '{name} is writing...' },
  dailyLineLabel: { ckb: 'وتەی ئەمڕۆ', en: "Today's thought" },
  nextDecoration: { ckb: 'دیاریی داهاتووی دۆڵەکەت: {item}', en: 'Next gift for your valley: {item}' },
  decorationEarned: { ckb: 'بەدەستت هێنا بە {how}', en: 'Earned for: {how}' },
  checkinTime: { ckb: 'کاتی پرسینەوەی ڕۆژانە', en: 'Daily check-in time' },
  holdToTalk: { ckb: 'پەنجەی پێوە بگرە و قسە بکە', en: 'Hold to talk' },
  releaseToSend: { ckb: 'بەری بدە بۆ ناردن', en: 'Release to send' },
  transcribing: { ckb: 'گوێ دەگرم...', en: 'Listening...' },
  voiceUnavailable: {
    ckb: 'دەنگ هێشتا ئامادە نییە. تکایە بنووسە.',
    en: 'Voice is not available yet. Please type instead.',
  },
  speakReplies: { ckb: 'وەڵامەکان بە دەنگ', en: 'Speak replies' },
  weatherSetting: { ckb: 'کەشوهەوای شوێنەکەم', en: 'Weather where I am' },
  weatherHelp: {
    ckb: '{name} کەشوهەوای ئێستای ناوچەکەت دەزانێت. تەنها شوێنێکی نزیکەیی (نزیکەی ١٠ کیلۆمەتر) بەکاردێت و پاشەکەوت ناکرێت.',
    en: '{name} knows the current weather in your area. Only a rough location (about 10 km) is used, and it is not stored.',
  },
  weatherDenied: {
    ckb: 'ڕێگەی شوێن نەدرا، بۆیە کەشوهەوا کار ناکات. دەتوانیت لە ڕێکخستنەکانی ئامێرەکەتدا ڕێگە بدەیت.',
    en: 'Location was not allowed, so weather is off. You can allow it in your device settings.',
  },
  continue: { ckb: 'بەردەوام بە', en: 'Continue' },
  save: { ckb: 'پاشەکەوت', en: 'Save' },
  off: { ckb: 'کوژاوە', en: 'Off' },
  settingsLink: { ckb: 'ناو و دەنگ', en: 'Name & voice' },
  settingsTitle: { ckb: 'ناو، دەنگ و پرسینەوە', en: 'Name, voice and check-ins' },
  journalSaveFailed: { ckb: 'نەتوانرا پاشەکەوت بکرێت. دواتر هەوڵ بدەرەوە.', en: "Couldn't save to the journal. Try again later." },
  journalNeedsChat: { ckb: 'سەرەتا شتێک بنووسە، پاشان پاشەکەوتی بکە.', en: 'Say something first, then save it.' },
  micDenied: { ckb: 'ڕێگە بە مایکرۆفۆن نەدراوە.', en: 'Microphone access was not allowed.' },
  checkinHelp: {
    ckb: '{name} لەم کاتەدا نامەیەکی بچووکت بۆ دەنێرێت.',
    en: '{name} will send you a short message at this time.',
  },
  todayActivityLabel: { ckb: 'چالاکی ئەمڕۆ', en: "Today's activity" },
  decorationsTitle: { ckb: 'دۆڵەکەت', en: 'Your valley' },
  plantedMemory: { ckb: 'لە دۆڵەکەتدا چێنرا: {content}', en: 'Planted in your valley: {content}' },
  accessoriesTitle: { ckb: 'ڕازاندنەوەی {name}', en: 'Style {name}' },
  accessoryLocked: { ckb: 'بۆ کردنەوەی ئەمە: {how}', en: 'To unlock: {how}' },
  valleyView: { ckb: 'دۆڵەکە', en: 'Valley' },
  talkMode: { ckb: 'گفتوگۆی دەنگی', en: 'Talk' },
  exitTalkMode: { ckb: 'نووسین', en: 'Chat' },
  thinking: { ckb: '{name} بیر دەکاتەوە...', en: '{name} is thinking...' },
  resetCamera: { ckb: 'ناوەڕاست', en: 'Center' },
  attachPhoto: { ckb: 'وێنەیەک بنێرە', en: 'Send photo' },
  photoAttached: { ckb: 'وێنە ئامادەیە', en: 'Photo attached' },
  removePhoto: { ckb: 'لابردنی وێنە', en: 'Remove photo' },
  photoMessageFallback: { ckb: 'سەیری ئەم وێنەیە بکە!', en: 'Look at this photo!' },
  liveCall: { ckb: 'پەیوەندی ڕاستەوخۆ', en: 'Live Call' },
  endCall: { ckb: 'کۆتایی پەیوەندی', en: 'End Call' },
  liveConnecting: { ckb: 'پەیوەندی دەبەسترێت...', en: 'Connecting live voice...' },
  liveListening: { ckb: 'دەست بە قسەکردن بکە — {name} گوێت لێ دەگرێت', en: 'Speak naturally — {name} is listening' },
  liveSpeaking: { ckb: '{name} قسە دەکات...', en: '{name} is speaking...' },
  liveUnavailable: { ckb: 'پەیوەندی ڕاستەوخۆ تەنها لە وێبگەڕدا بەردەستە', en: 'Live call requires browser audio & Gemini key' },
  vibeCard: { ckb: 'کارتی ئەمڕۆ', en: 'Vibe Card' },
  vibeCardTitle: { ckb: 'کارتی ڕۆژانەی دۆڵەکە', en: 'Daily Valley Card' },
  downloadCard: { ckb: 'داگرتنی وێنە', en: 'Download PNG' },
  copyThought: { ckb: 'کۆپیکردنی وتە', en: 'Copy Thought' },
  copied: { ckb: 'کۆپی کرا!', en: 'Copied!' },
  energyLabel: { ckb: 'وزەی دۆڵ: {n}', en: 'Valley Energy: {n}' },
  shopTabStyle: { ckb: 'ڕازاندنەوە', en: 'Accessories' },
  shopTabColors: { ckb: 'ڕەنگەکان', en: 'Colors' },
  shopTabProps: { ckb: 'دۆڵەکە', en: 'Valley Props' },
  placeProp: { ckb: 'دابنێ', en: 'Place' },
  removeProp: { ckb: 'لاببە', en: 'Remove' },
  needEnergy: { ckb: 'پێویستی بە {n} وزەی دۆڵە', en: 'Requires {n} Valley Energy' },
  signInTab: { ckb: 'چوونەژوورەوە', en: 'Sign In' },
  newAccountTab: { ckb: 'هەژماری نوێ', en: 'New Account' },
  emailLabel: { ckb: 'ئیمەیڵ', en: 'Email' },
  emailPlaceholder: { ckb: 'name@example.com', en: 'name@example.com' },
  passwordLabel: { ckb: 'وشەی نهێنی', en: 'Password' },
  passwordPlaceholder: { ckb: 'لانی کەم ٨ پیت', en: 'At least 8 characters' },
  optionalAccountHint: {
    ckb: 'ئارەزوومەندانە — بۆ پاراستنی دۆڵەکەت لە نێوان ئامێرەکاندا',
    en: 'Optional — sync & recover your valley across devices',
  },
  signInButton: { ckb: 'چوونەژوورەوە', en: 'Sign In' },
  serverUnreachable: {
    ckb: 'ناتوانین بگەینە سێرڤەرەکە. پەیوەندیی ئینتەرنێتەکەت بپشکنە و دووبارە هەوڵ بدەرەوە.',
    en: "Can't reach the server. Check your connection and try again.",
  },
  replyFailed: {
    ckb: '{name} ئێستا نەیتوانی وەڵام بداتەوە. تکایە دووبارە هەوڵ بدەرەوە.',
    en: "{name} couldn't answer just now. Please try again.",
  },
  authInvalidCredentials: {
    ckb: 'ئیمەیڵ یان وشەی نهێنی هەڵەیە.',
    en: 'Invalid email or password.',
  },
  accountSectionTitle: { ckb: 'هەژمار و هاوکاتکردن', en: 'Account & Cross-Device Sync' },
  claimAccountButton: { ckb: 'بەستنەوەی ئیمەیڵ و وشەی نهێنی', en: 'Save Email Recovery' },
  accountClaimed: {
    ckb: 'هەژمارەکەت بە ئیمەیڵ پارێزرا.',
    en: 'Account saved for cross-device recovery.',
  },
  signedInAs: { ckb: 'پەیوەستە بە: {email}', en: 'Synced as: {email}' },
  selectPlan: { ckb: 'هەڵبژاردن', en: 'Choose Plan' },
  activePlan: { ckb: 'چالاکە', en: 'Active' },
  dailyMessagesUsed: {
    ckb: 'نامەکانی ئەمڕۆ: {used} لە {limit}',
    en: 'Today: {used} / {limit} messages',
  },
  dailyLimitReached: {
    ckb: 'گەیشتیتە سنووری نامەی ڕۆژانەی پلانی بەخۆڕایی. سبەی دووبارە دەست پێ دەکاتەوە، و پلانی پریمیۆم بەم زووانە دێت.',
    en: 'Daily free message limit reached. It resets tomorrow, and Premium is coming soon.',
  },
  planAndUsage: { ckb: 'پلان و سنوور', en: 'Plan & Limits' },
  ritualsTitle: { ckb: 'چالاکییەکانی ئەمڕۆ', en: 'Daily Rituals' },
  ritualBreathe: { ckb: 'هەناسەدان', en: 'Breathe' },
  ritualProverb: { ckb: 'پەندی کوردی', en: 'Proverb' },
  ritualGoal: { ckb: 'ئامانج', en: 'Goal Step' },
  breatheInhale: { ckb: 'هەناسە هەڵمژە...', en: 'Breathe in...' },
  breatheHold: { ckb: 'ڕایبگرە...', en: 'Hold gently...' },
  breatheExhale: { ckb: 'هەناسە بدەرەوە...', en: 'Breathe out...' },
  breatheComplete: { ckb: 'هەست بە ئارامیی چیاکان بکە.', en: 'Steady as the mountains.' },
  startBreathing: { ckb: 'دەستپێکردن (١ خولەک)', en: 'Start 1-Min Calm' },
  stopBreathing: { ckb: 'وەستان', en: 'Pause' },
  shareReflection: { ckb: 'پاشەکەوت بکە', en: 'Save & Reflect' },
  reflectionPlaceholder: {
    ckb: 'هەستت چۆنە؟ شتێکی کورت بنووسە...',
    en: 'Write a brief thought or gratitude...',
  },
  goalStepPlaceholder: {
    ckb: 'ئەمڕۆ چ هەنگاوێکی بچووک دەنێیت؟',
    en: 'What small goal step will you take today?',
  },
  ritualSaved: {
    ckb: 'چالاکییەکە لە دۆڵەکەتدا تۆمار کرا!',
    en: 'Ritual recorded in your valley!',
  },
  weeklyRecap: { ckb: 'پوختەی هەفتە', en: 'Week Recap' },
  weeklyTitle: { ckb: 'هەفتەکەت لە دۆڵەکەدا', en: 'Your Week in the Valley' },
  weeklyVisits: { ckb: 'ڕۆژانی سەردان', en: 'Visit Days' },
  weeklyMemories: { ckb: 'یادەوەری نوێ', en: 'Memories' },
  weeklyMessages: { ckb: 'نامەکان', en: 'Messages' },
  weeklyRituals: { ckb: 'چالاکییەکان', en: 'Rituals' },
  weeklyTopFocus: { ckb: 'بابەتە سەرەکییەکان', en: 'Top Themes' },
  weeklyDownload: { ckb: 'داگرتنی کارتی هەفتە', en: 'Download Recap PNG' },
  soundscapeOn: { ckb: 'دەنگی سروشت: کراوە', en: 'Valley Audio On' },
  soundscapeOff: { ckb: 'دەنگی سروشت: داخراوە', en: 'Valley Audio' },
  installApp: { ckb: 'دامەزراندنی ئەپ', en: 'Install App' },
  installOnIOS: { ckb: 'زیادکردن بۆ سکرینی ئایفۆن', en: 'Install on iOS' },
  iosInstallTitle: { ckb: 'لە سافارییەوە زیادی بکە', en: 'Add to Home Screen' },
  iosInstallSteps: {
    ckb: '١. لە خوارەوە لە دوگمەی Share بدە.\n٢. Add to Home Screen هەڵبژێرە.',
    en: '1. Tap the Share button in Safari.\n2. Scroll down and tap Add to Home Screen.',
  },
  offlineBanner: {
    ckb: 'بێ ئینتەرنێت — زانیارییە پاشەکەوتکراوەکان پیشان دەدرێن',
    en: 'Offline — showing saved valley data',
  },
  webNotifyEnable: { ckb: 'چالاککردنی ئاگادارکردنەوەی وێبگەڕ', en: 'Enable Browser Check-Ins' },
  webNotifyGranted: { ckb: 'ئاگادارکردنەوەی وێبگەڕ چالاکە', en: 'Browser check-ins active' },
  testCheckinNow: { ckb: 'نموونەی ئاگادارکردنەوە تاقی بکەرەوە', en: 'Preview Check-In Notification' },
  signOut: { ckb: 'چوونەدەرەوە', en: 'Sign Out' },
  questsTitle: { ckb: 'ئەرکەکانی ئەمڕۆ', en: 'Today’s Quests' },
  valleyBloomLabel: { ckb: 'ئەرکەکانی ئەمڕۆ: {done} لە {total} تەواو بوون', en: 'Today: {done} of {total} quests done' },
  valleyBloomedToast: {
    ckb: 'دۆڵەکەت ئەمڕۆ بە تەواوی گەشایەوە!',
    en: 'Your valley is in full bloom today!',
  },
  callCompanion: { ckb: 'پەیوەندی', en: 'Call' },
  chatAction: { ckb: 'گفتوگۆ', en: 'Chat' },
  styleAction: { ckb: 'ڕازاندنەوە', en: 'Style' },
  moreMenu: { ckb: 'زیاتر', en: 'More' },
  pickSpiritColor: { ckb: 'ڕەنگی ڕۆحەکەت هەڵبژێرە', en: 'Choose your spirit color' },
  diaryAfterTalkPrompt: {
    ckb: 'پەڕەی ڕۆژنووسی ئەمڕۆت بنووسین؟',
    en: 'Save today’s conversation to your Diary?',
  },
  diarySaveNow: { ckb: 'پاشەکەوتی بکە', en: 'Write Diary Page' },
  vibeDimensionsTitle: { ckb: 'ڕەهەندەکانی کەسایەتی', en: 'Vibe Dimensions' },
  tabsTitle: { ckb: 'پلان و لیستەکان', en: 'Plans & Lists' },
  tabGoals: { ckb: 'ئامانجەکان', en: 'Goals' },
  tabPlans: { ckb: 'پلانی ڕۆژ', en: 'Plans' },
  tabLists: { ckb: 'بیرۆکە و لیست', en: 'Lists' },
  addPlanPlaceholder: {
    ckb: 'ئامانج، هەنگاو یان بیرۆکەیەک بنووسە...',
    en: 'Add a goal, step, or list item...',
  },
  addPlanButton: { ckb: 'زیادکردن', en: 'Add' },
  plansEmpty: {
    ckb: 'هێشتا هیچ شتێک لێرە نییە. هەنگاوێک زیاد بکە یان لە گفتوگۆدا باسی بکە.',
    en: 'Nothing here yet. Add a step above or ask your companion in chat.',
  },
  discussWithCompanion: { ckb: 'لەگەڵ {name} باسی بکە', en: 'Talk about this' },
  storyEyebrow: { ckb: 'چیرۆکی دۆڵەکەی {name}', en: '{name}’s Valley Story' },
  storyReplyBtn: { ckb: 'وەڵامی چیرۆک بدەرەوە', en: 'Talk About Story' },
  autoPlanToast: { ckb: 'لە پلان و لیستەکانتدا تۆمار کرا', en: 'Updated Plans & Lists from chat' },
  storyChapterLabel: { ckb: 'بەشی {n} لە {total}', en: 'Chapter {n} of {total}' },
  storyKeepsakesLabel: { ckb: 'یادگاری چیرۆکەکان: {n}', en: 'Story keepsakes: {n}' },
  vibeTabCard: { ckb: 'کارتەکەم', en: 'My Card' },
  vibeTabCompare: { ckb: 'بەراورد لەگەڵ هاوڕێ', en: 'Compare' },
  vibeShareCodeLabel: { ckb: 'کۆدی کەسایەتییەکەت', en: 'Your Vibe Code' },
  copyVibeCode: { ckb: 'کۆپیکردنی کۆد', en: 'Copy Vibe Code' },
  vibeCodeCopied: { ckb: 'کۆد کۆپی کرا!', en: 'Vibe Code copied!' },
  friendCodePlaceholder: { ckb: 'کۆدی هاوڕێکەت لێرە دابنێ...', en: 'Paste a friend’s Vibe Code...' },
  compareButton: { ckb: 'بەراوردکردن', en: 'Compare Vibes' },
  invalidVibeCode: { ckb: 'کۆدەکە دروست نییە، تکایە بیپشکنەرەوە.', en: 'That Vibe Code looks invalid. Check it and try again.' },
  resonanceLabel: { ckb: 'گونجاوی: {n}٪', en: 'Resonance: {n}%' },
} satisfies Record<string, LocalizedText>;

// --- Greeting and check-in text --------------------------------------------------

/** The companion's first message, using the name the user chose. */
export function greetingFor(
  user: Pick<UserProfile, 'companionName'> | null | undefined,
  language: SupportedLanguage,
): string {
  const name = companionNameFor(user, language);
  return COMPANION.sampleGreeting[language].split(COMPANION.name[language]).join(name);
}

/** Minimal memory shape, so the mobile app can pass what it has in state. */
interface CheckinMemory {
  category: string;
  content: string;
  isActive: boolean;
}

/**
 * Text of the daily check-in notification, written as if the companion messages
 * first. Asks after the newest goal or life event when there is one, otherwise
 * offers today's activity, otherwise a plain hello.
 */
export function checkinMessageFor(params: {
  companionName: string;
  userName: string;
  memories: CheckinMemory[];
  activity?: string;
  language: SupportedLanguage;
  /** Picks among memories so the question changes day to day. */
  day: string;
}): { title: string; body: string } {
  const { companionName, userName, memories, activity, language, day } = params;
  const ckb = language === 'ckb';
  const threads = memories.filter(
    (m) => m.isActive && (m.category === 'goal' || m.category === 'life_event'),
  );
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const thread = threads.length ? threads[h % Math.min(threads.length, 5)] : null;
  const strip = (s: string) => s.replace(/[.!؟?]+$/u, '');

  let body: string;
  if (thread) {
    body = ckb
      ? `سڵاو ${userName}، بیرم لە «${strip(thread.content)}» دەکردەوە. چۆن دەڕوات؟`
      : `Hi ${userName}, I was thinking about "${strip(thread.content)}". How is it going?`;
  } else if (activity) {
    body = ckb
      ? `سڵاو ${userName}، پرسیاری ئەمڕۆم بۆت: ${strip(activity)}؟`
      : `Hi ${userName}, today's little question: ${strip(activity)}?`;
  } else {
    body = ckb ? `سڵاو ${userName}، ڕۆژەکەت چۆن بوو؟` : `Hi ${userName}, how was your day?`;
  }
  return { title: companionName, body };
}
