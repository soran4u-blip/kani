import { COMPANION } from './characters.js';
import type { LocalizedText, SupportedLanguage, UserProfile } from './types.js';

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
    name: { ckb: 'کورسی دانیشتن', en: 'A bench' },
    howEarned: { ckb: 'یەکەم تێبینی ڕۆژژمێرەکەت', en: 'Your first journal entry' },
    stat: 'journalEntries',
    needed: 1,
  },
  {
    id: 'kite',
    name: { ckb: 'کۆلارە', en: 'A kite' },
    howEarned: { ckb: 'سێ ڕۆژ سەردانی دۆڵەکە', en: 'Visiting the valley on 3 days' },
    stat: 'visitDays',
    needed: 3,
  },
  {
    id: 'well',
    name: { ckb: 'بیری ئاو', en: 'A well' },
    howEarned: { ckb: 'باسکردنی سێ ئامانج', en: 'Sharing 3 goals' },
    stat: 'goals',
    needed: 3,
  },
  {
    id: 'swing',
    name: { ckb: 'جۆلانە', en: 'A swing' },
    howEarned: { ckb: 'پێنج تێبینی لە ڕۆژژمێردا', en: '5 journal entries' },
    stat: 'journalEntries',
    needed: 5,
  },
  {
    id: 'bunting',
    name: { ckb: 'ڕیزە ئاڵا', en: 'Bunting' },
    howEarned: { ckb: 'حەوت ڕۆژ سەردانی دۆڵەکە', en: 'Visiting the valley on 7 days' },
    stat: 'visitDays',
    needed: 7,
  },
  {
    id: 'beehive',
    name: { ckb: 'کەندووی هەنگ', en: 'A beehive' },
    howEarned: { ckb: 'پازدە یادەوەری لە دەفتەرەکەدا', en: '15 memories in your notebook' },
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
    line: { ckb: 'چیاکان هێواش گەورە دەبن، تۆش وا.', en: 'Mountains grow slowly, and so do you.' },
    activity: { ckb: 'کەسێک کە دەتەوێت سوپاسی بکەیت', en: 'Someone you would like to thank' },
  },
  {
    line: { ckb: 'هەناسەیەکی قووڵ، پاشان دەست پێ بکە.', en: 'One deep breath, then begin.' },
    activity: { ckb: 'یەک کار کە سبەی دەتەوێت بیکەیت', en: 'One thing you want to do tomorrow' },
  },
  {
    line: { ckb: 'تۆ زیاتر لەوە بەهێزیت کە بیری لێ دەکەیتەوە.', en: 'You are stronger than you think.' },
    activity: { ckb: 'کاتێک کە شانازیت بە خۆتەوە کرد', en: 'A time you were proud of yourself' },
  },
  {
    line: { ckb: 'پیاسەیەکی کورت مێشک ڕووناک دەکاتەوە.', en: 'A short walk clears the mind.' },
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

export type SpiritAccessoryId = 'none' | 'blossom_crown' | 'tea_scarf' | 'lantern_charm' | 'gold_sprout';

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
    howUnlocked: { ckb: 'یەکەم تێبینی ڕۆژژمێر', en: 'Your first journal entry' },
    stat: 'journalEntries',
    needed: 1,
  },
  {
    id: 'lantern_charm',
    name: { ckb: 'چرای گەشاوە', en: 'Lantern Charm' },
    howUnlocked: { ckb: 'سێ ڕۆژ سەردانی دۆڵەکە', en: 'Visit the valley on 3 days' },
    stat: 'visitDays',
    needed: 3,
  },
  {
    id: 'gold_sprout',
    name: { ckb: 'لقە زێڕینە', en: 'Golden Sprout' },
    howUnlocked: { ckb: 'دوو ئامانج لە یادەوەری', en: 'Share 2 goals' },
    stat: 'goals',
    needed: 2,
  },
];

export function unlockedAccessories(stats: ValleyStats): SpiritAccessoryId[] {
  return SPIRIT_ACCESSORIES.filter(
    (a) => !a.stat || stats[a.stat] >= (a.needed ?? 0),
  ).map((a) => a.id);
}

// --- Spirit Color Variants & Custom Valley Props (Tolan-style Shop) ---------

export type SpiritColorId = 'sage' | 'sky' | 'rose' | 'amber' | 'lavender';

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

export type ValleyPropId = 'campfire' | 'samovar' | 'pine_grove' | 'flower_ring' | 'stone_arch';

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
    name: { ckb: 'کێلی بەردین', en: 'Mountain Cairn' },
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

export interface PlacedValleyProp {
  id: ValleyPropId;
  slot: number;
}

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
  journalTitle: { ckb: 'ڕۆژژمێر', en: 'Journal' },
  journalEmpty: {
    ckb: 'هێشتا هیچ تێبینییەک نییە. دوای گفتوگۆیەک، {name} دەتوانێت کورتەیەکی بۆ بنووسێت.',
    en: 'No entries yet. After a conversation, {name} can write a short note about it.',
  },
  saveToJournal: { ckb: 'پاشەکەوت لە ڕۆژژمێر', en: 'Save to journal' },
  journalSaved: { ckb: 'لە ڕۆژژمێرەکەتدا پاشەکەوت کرا', en: 'Saved to your journal' },
  journalWriting: { ckb: '{name} دەنووسێت...', en: '{name} is writing...' },
  dailyLineLabel: { ckb: 'وتەی ئەمڕۆ', en: "Today's thought" },
  nextDecoration: { ckb: 'داهاتوو لە دۆڵەکەدا: {item}', en: 'Next in your valley: {item}' },
  decorationEarned: { ckb: 'بەدەستت هێنا: {how}', en: 'Earned for: {how}' },
  checkinTime: { ckb: 'کاتی پرسینەوەی ڕۆژانە', en: 'Daily check-in time' },
  holdToTalk: { ckb: 'دابگرە و قسە بکە', en: 'Hold to talk' },
  releaseToSend: { ckb: 'بەری بدە بۆ ناردن', en: 'Release to send' },
  transcribing: { ckb: 'گوێ دەگرم...', en: 'Listening...' },
  voiceUnavailable: {
    ckb: 'دەنگ هێشتا ئامادە نییە. تکایە بنووسە.',
    en: 'Voice is not available yet. Please type instead.',
  },
  speakReplies: { ckb: 'وەڵامەکان بە دەنگ', en: 'Speak replies' },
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
  accessoryLocked: { ckb: 'بۆ کردنەوە: {how}', en: 'Unlock: {how}' },
  valleyView: { ckb: 'دۆڵەکە', en: 'Valley' },
  talkMode: { ckb: 'گفتوگۆی دەنگی', en: 'Talk' },
  exitTalkMode: { ckb: 'نووسین', en: 'Chat' },
  thinking: { ckb: '{name} بیردەکاتەوە...', en: '{name} is thinking...' },
  resetCamera: { ckb: 'سەرەتا', en: 'Center' },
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
