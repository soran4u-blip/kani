import { LocalizedText, MemoryCategory, SupportedLanguage } from './types.js';

export interface WelcomeScreenConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
  ctaLabel: LocalizedText;
}

export const WELCOME_CONFIG: WelcomeScreenConfig = {
  title: {
    ckb: 'هاوڕێ بناسە، ڕۆحە بچووکەکەی چیاکان',
    en: 'Meet Hawrê, the little mountain spirit',
  },
  subtitle: {
    ckb: 'هاوڕێ هاوەڵی دۆستانەتە بۆ ژیانی ڕۆژانە؛ گوێت لێ دەگرێت، ڕێنماییت دەکات و لەگەڵت گەشە دەکات.',
    en: 'Hawrê is your friendly companion for everyday life — listening, guiding, and growing with you.',
  },
  ctaLabel: {
    ckb: 'هاوڕێ بناسە',
    en: 'Meet Hawrê',
  },
};

// ---------------------------------------------------------------------------
// Conversational reading: a few questions the character asks right after sign-up.
// The answers pick a "reading" (what kind of support the user wants) and seed the
// Memory Notebook, so the first real chat already feels personal.

export type ReadingArchetypeId = 'listener' | 'motivator' | 'calm' | 'explorer';

export interface ReadingArchetype {
  id: ReadingArchetypeId;
  emoji: string;
  name: LocalizedText;
  description: LocalizedText;
  /** What the character promises, shown on the match screen. */
  promise: LocalizedText;
  /** Added to the character's system prompt (English, for the model). */
  aiStyle: string;
}

export const READING_ARCHETYPES: Record<ReadingArchetypeId, ReadingArchetype> = {
  listener: {
    id: 'listener',
    emoji: '💬',
    name: { ckb: 'دڵ بە دڵ', en: 'The Heart-to-Heart' },
    description: {
      ckb: 'تۆ کەسێکت دەوێت کە بە ڕاستی گوێت لێ بگرێت، بەبێ پەلە و بەبێ حوکمدان.',
      en: 'You want someone who truly listens, without rushing you and without judging.',
    },
    promise: {
      ckb: 'هاوڕێ هەمیشە ئامادەیە گوێت لێ بگرێت و ئەوەی گرنگە بۆت لەبیری بێت.',
      en: 'Hawrê will always make time to listen, and remember what matters to you.',
    },
    aiStyle:
      'The user mainly wants to be heard. Listen first, reflect their feelings back, ask gentle follow-up questions, and only give advice when they ask for it.',
  },
  motivator: {
    id: 'motivator',
    emoji: '⛰️',
    name: { ckb: 'ئامانجخواز', en: 'The Goal-Setter' },
    description: {
      ckb: 'تۆ ئامانجت هەیە و دەتەوێت هەنگاو بە هەنگاو بەرەو پێشەوە بچیت.',
      en: 'You have things you want to achieve, and you want to move forward step by step.',
    },
    promise: {
      ckb: 'هاوڕێ یارمەتیت دەدات ئامانجە گەورەکان بکەیتە هەنگاوی بچووک و بەردەوام بیت.',
      en: 'Hawrê will help you turn big goals into small steps, and cheer you on.',
    },
    aiStyle:
      'The user wants momentum. Be encouraging and practical: help break goals into small next steps, check in on progress, and celebrate small wins.',
  },
  calm: {
    id: 'calm',
    emoji: '🍃',
    name: { ckb: 'ئارامیخواز', en: 'The Calm-Seeker' },
    description: {
      ckb: 'ژیان سەرقاڵە و تۆ شوێنێکی ئارامت دەوێت بۆ پشوودان و هێمنبوونەوە.',
      en: 'Life is busy, and you want a calm place to breathe and slow down.',
    },
    promise: {
      ckb: 'هاوڕێ شوێنێکی ئارامت بۆ دروست دەکات، هەر کاتێک پێویستت پێی بێت.',
      en: 'Hawrê will be a calm place for you, whenever you need one.',
    },
    aiStyle:
      'The user wants calm. Use a slow, soothing tone, keep things simple, offer small grounding ideas (breathing, a short walk, tea), and never add pressure.',
  },
  explorer: {
    id: 'explorer',
    emoji: '🧭',
    name: { ckb: 'گەڕیدە', en: 'The Explorer' },
    description: {
      ckb: 'تۆ کونجکاویت، حەزت لە فێربوون و بیرۆکەی نوێ و گفتوگۆی خۆشە.',
      en: 'You are curious, and you enjoy learning, new ideas and good conversation.',
    },
    promise: {
      ckb: 'هاوڕێ لەگەڵت بیرۆکە و چیرۆک و شتی نوێ دەدۆزێتەوە.',
      en: 'Hawrê will explore ideas, stories and new things with you.',
    },
    aiStyle:
      'The user is curious. Be playful and interesting: share small stories, Kurdish culture and ideas, ask thought-provoking questions, and follow their curiosity.',
  },
};

export interface ReadingOption {
  id: string;
  label: LocalizedText;
  /** Points towards each reading. */
  weights?: Partial<Record<ReadingArchetypeId, number>>;
  /** Saved to the Memory Notebook when chosen. */
  memory?: { category: MemoryCategory; text: LocalizedText };
}

export interface ReadingQuestion {
  id: string;
  /** Asked by the character. `{name}` is replaced with the user's name. */
  prompt: LocalizedText;
  options: ReadingOption[];
}

export const READING_QUESTIONS: ReadingQuestion[] = [
  {
    id: 'reason',
    prompt: {
      ckb: 'خۆشحاڵم بە ناسینت، {name}! پێم بڵێ، چی تۆی هێنایە ئێرە؟',
      en: "So glad to meet you, {name}! Tell me, what brings you here?",
    },
    options: [
      {
        id: 'talk',
        label: { ckb: 'کەسێک بۆ قسەکردن', en: 'Someone to talk to' },
        weights: { listener: 3 },
      },
      {
        id: 'goals',
        label: { ckb: 'گەیشتن بە ئامانجەکانم', en: 'Reaching my goals' },
        weights: { motivator: 3 },
      },
      {
        id: 'calm',
        label: { ckb: 'ئارامتر بوون', en: 'Feeling calmer' },
        weights: { calm: 3 },
      },
      {
        id: 'explore',
        label: { ckb: 'فێربوون و دۆزینەوەی شتی نوێ', en: 'Learning and exploring' },
        weights: { explorer: 3 },
      },
    ],
  },
  {
    id: 'mood',
    prompt: {
      ckb: 'ئەم دواییانە هەستت چۆن بووە؟',
      en: 'How have you been feeling lately?',
    },
    options: [
      {
        id: 'good',
        label: { ckb: 'باش و پڕ وزە', en: 'Good and full of energy' },
        weights: { motivator: 1, explorer: 1 },
      },
      {
        id: 'stressed',
        label: { ckb: 'سەرقاڵ و ماندوو', en: 'Busy and stressed' },
        weights: { calm: 2 },
      },
      {
        id: 'lonely',
        label: { ckb: 'کەمێک تەنیا', en: 'A bit lonely' },
        weights: { listener: 2 },
      },
      {
        id: 'mixed',
        label: { ckb: 'جاری باش، جاری خراپ', en: 'Up and down' },
        weights: { listener: 1, calm: 1 },
      },
    ],
  },
  {
    id: 'day',
    prompt: {
      ckb: 'زۆربەی ڕۆژت بە چییەوە سەرقاڵە؟',
      en: 'What takes up most of your day?',
    },
    options: [
      {
        id: 'study',
        label: { ckb: 'خوێندن', en: 'Studying' },
        memory: { category: 'life_event', text: { ckb: 'خوێندکارە.', en: 'Is a student.' } },
      },
      {
        id: 'work',
        label: { ckb: 'کار', en: 'Work' },
        memory: {
          category: 'life_event',
          text: { ckb: 'زۆربەی ڕۆژ کار دەکات.', en: 'Works most of the day.' },
        },
      },
      {
        id: 'family',
        label: { ckb: 'خێزان و ماڵەوە', en: 'Family and home' },
        memory: {
          category: 'life_event',
          text: {
            ckb: 'زۆربەی ڕۆژ بە خێزان و ماڵەوە سەرقاڵە.',
            en: 'Spends most of the day on family and home.',
          },
        },
      },
      {
        id: 'searching',
        label: { ckb: 'بە دوای هەنگاوی داهاتوومدا دەگەڕێم', en: "Figuring out what's next" },
        weights: { motivator: 1, explorer: 1 },
        memory: {
          category: 'goal',
          text: {
            ckb: 'بە دوای هەنگاوی داهاتووی ژیانیدا دەگەڕێت.',
            en: 'Is figuring out their next step in life.',
          },
        },
      },
    ],
  },
  {
    id: 'support',
    prompt: {
      ckb: 'کاتێک شتەکان قورس دەبن، چی زیاتر یارمەتیت دەدات؟',
      en: 'When things get hard, what helps you most?',
    },
    options: [
      {
        id: 'listen',
        label: { ckb: 'کەسێک گوێم لێ بگرێت', en: 'Someone who listens' },
        weights: { listener: 2 },
        memory: {
          category: 'preference',
          text: {
            ckb: 'کاتی ناخۆشی حەز دەکات کەسێک گوێی لێ بگرێت.',
            en: 'When things are hard, wants someone to listen.',
          },
        },
      },
      {
        id: 'advice',
        label: { ckb: 'ئامۆژگاری کردەیی', en: 'Practical advice' },
        weights: { motivator: 2 },
        memory: {
          category: 'preference',
          text: {
            ckb: 'کاتی ناخۆشی ئامۆژگاری کردەیی بەلاوە باشە.',
            en: 'When things are hard, prefers practical advice.',
          },
        },
      },
      {
        id: 'distraction',
        label: { ckb: 'شتێکی ئارام بۆ لابردنی بیرم', en: 'A calm distraction' },
        weights: { calm: 2 },
        memory: {
          category: 'preference',
          text: {
            ckb: 'کاتی فشار شتێکی ئارامی بۆ لابردنی بیر پێ باشە.',
            en: 'When stressed, likes a calm distraction.',
          },
        },
      },
      {
        id: 'humor',
        label: { ckb: 'پێکەنین و گاڵتە', en: 'Humor' },
        weights: { explorer: 2 },
        memory: {
          category: 'preference',
          text: {
            ckb: 'گاڵتە و پێکەنین لە کاتی ناخۆشیدا یارمەتی دەدات.',
            en: 'Humor helps them through hard times.',
          },
        },
      },
    ],
  },
  {
    id: 'style',
    prompt: {
      ckb: 'دوایین پرسیار: حەز دەکەیت چۆن قسەت لەگەڵ بکەم؟',
      en: 'Last one: how would you like me to talk with you?',
    },
    options: [
      {
        id: 'short',
        label: { ckb: 'کورت و سادە', en: 'Short and simple' },
        memory: {
          category: 'preference',
          text: { ckb: 'وەڵامی کورت و سادەی پێ باشە.', en: 'Prefers short, simple replies.' },
        },
      },
      {
        id: 'warm',
        label: { ckb: 'گەرم و بە وردی', en: 'Warm and detailed' },
        weights: { listener: 1 },
        memory: {
          category: 'preference',
          text: { ckb: 'حەزی لە گفتوگۆی گەرم و درێژە.', en: 'Enjoys warm, detailed conversations.' },
        },
      },
      {
        id: 'playful',
        label: { ckb: 'گاڵتەئامێز', en: 'Playful' },
        weights: { explorer: 1 },
        memory: {
          category: 'preference',
          text: { ckb: 'حەزی لە قسەی گاڵتەئامێزە.', en: 'Likes a playful tone.' },
        },
      },
      {
        id: 'direct',
        label: { ckb: 'ڕاستەوخۆ و ڕاشکاو', en: 'Direct and honest' },
        weights: { motivator: 1 },
        memory: {
          category: 'preference',
          text: {
            ckb: 'وەڵامی ڕاستەوخۆ و ڕاشکاوی دەوێت.',
            en: 'Wants direct, honest answers.',
          },
        },
      },
    ],
  },
];

/** questionId → optionId */
export type ReadingAnswers = Record<string, string>;

export interface ReadingResult {
  archetype: ReadingArchetypeId;
  memories: Array<{ category: MemoryCategory; content: string }>;
}

/** Returns an error message, or null when every question has a valid answer. */
export function validateReadingAnswers(answers: ReadingAnswers): string | null {
  for (const q of READING_QUESTIONS) {
    const chosen = answers[q.id];
    if (!chosen) return `Missing answer for "${q.id}"`;
    if (!q.options.some((o) => o.id === chosen)) return `Unknown answer for "${q.id}"`;
  }
  return null;
}

/**
 * Scores the answers. Ties go to the reading picked in the first question
 * ("what brings you here"), since that is the user's own stated reason.
 */
export function scoreReading(answers: ReadingAnswers, language: SupportedLanguage): ReadingResult {
  const scores: Record<ReadingArchetypeId, number> = {
    listener: 0,
    motivator: 0,
    calm: 0,
    explorer: 0,
  };
  const memories: ReadingResult['memories'] = [];

  for (const q of READING_QUESTIONS) {
    const option = q.options.find((o) => o.id === answers[q.id]);
    if (!option) continue;
    for (const [id, points] of Object.entries(option.weights ?? {})) {
      scores[id as ReadingArchetypeId] += points ?? 0;
    }
    if (option.memory) {
      memories.push({ category: option.memory.category, content: option.memory.text[language] });
    }
  }

  const firstChoice = READING_QUESTIONS[0].options.find(
    (o) => o.id === answers[READING_QUESTIONS[0].id],
  );
  const preferred = Object.keys(firstChoice?.weights ?? {})[0] as ReadingArchetypeId | undefined;

  let best: ReadingArchetypeId = preferred ?? 'listener';
  for (const id of Object.keys(scores) as ReadingArchetypeId[]) {
    if (scores[id] > scores[best]) best = id;
  }
  return { archetype: best, memories };
}

export function isReadingArchetype(id: string | undefined): id is ReadingArchetypeId {
  return Boolean(id && id in READING_ARCHETYPES);
}

// ---------------------------------------------------------------------------
// Plans shown on the paywall. Payments are not wired up yet, so premium is
// shown as "coming soon" and everyone continues on the free plan.

export interface PlanInfo {
  id: 'free' | 'premium';
  name: LocalizedText;
  features: LocalizedText[];
}

export const PLANS: PlanInfo[] = [
  {
    id: 'free',
    name: { ckb: 'بەخۆڕایی', en: 'Free' },
    features: [
      { ckb: '٢٥ نامە لە ڕۆژێکدا', en: '25 messages a day' },
      { ckb: 'دەفتەری یادەوەری', en: 'Memory Notebook' },
      { ckb: 'سۆرانی و ئینگلیزی', en: 'Sorani and English' },
    ],
  },
  {
    id: 'premium',
    name: { ckb: 'پریمیۆم', en: 'Premium' },
    features: [
      { ckb: '٥٠٠ نامە لە ڕۆژێکدا', en: '500 messages a day' },
      { ckb: '٦٠ خولەک قسەکردن بە دەنگ', en: '60 minutes of voice chat' },
      { ckb: 'هەموو شتەکانی پلانی بەخۆڕایی', en: 'Everything in Free' },
    ],
  },
];
