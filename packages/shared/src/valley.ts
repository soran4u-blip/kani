import type { LocalizedText, MemoryRecord } from './types.js';
import { earnedDecorations, nextDecoration } from './companion.js';
import type { DecorationId, DecorationRule, ValleyStats } from './companion.js';

// ---------------------------------------------------------------------------
// The companion's valley: which season and time of day it shows, and which
// objects grow in it from the user's memories. Pure functions, so the app,
// the API and tests all agree on what the valley looks like.
// ---------------------------------------------------------------------------

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

/** Season for a date in the northern hemisphere (Kurdistan and most of the diaspora). */
export function seasonFor(date: Date): Season {
  const m = date.getMonth(); // 0 = January
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

/** Newroz falls on 20 or 21 March; the valley celebrates from 18 to 24 March. */
export function isNewroz(date: Date): boolean {
  return date.getMonth() === 2 && date.getDate() >= 18 && date.getDate() <= 24;
}

export function timeOfDayFor(date: Date): TimeOfDay {
  const h = date.getHours();
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}

export type ValleyObjectKind = 'tree' | 'stone' | 'flowers' | 'lantern';

export interface ValleyObject {
  kind: ValleyObjectKind;
  memoryId: string;
  content: string;
  /** Position on the valley floor, in scene units (x right, z towards the viewer). */
  x: number;
  z: number;
  /** 0..1, how far the object has grown; older memories are bigger. */
  growth: number;
}

const KIND_BY_CATEGORY: Record<MemoryRecord['category'], ValleyObjectKind> = {
  goal: 'tree',
  life_event: 'stone',
  preference: 'flowers',
  pattern: 'lantern',
  note: 'lantern',
};

/** Where each kind of object may stand: a garden for trees, a side path for stones, and so on. */
const ZONES: Record<ValleyObjectKind, { x: [number, number]; z: [number, number] }> = {
  tree: { x: [-3.4, -1.2], z: [1.0, 3.0] },
  flowers: { x: [1.2, 3.4], z: [1.0, 3.0] },
  // A stepping-stone path at the front left, so stones never stand in front of the spirit.
  stone: { x: [-2.7, -1.1], z: [3.1, 3.9] },
  lantern: { x: [-3.6, 3.6], z: [-0.2, 0.6] },
};

/** Per kind, at most this many objects stand in the valley (the newest win). */
export const VALLEY_LIMITS: Record<ValleyObjectKind, number> = {
  tree: 5,
  flowers: 5,
  stone: 6,
  lantern: 4,
};

/** A stable number in [0, 1) from a string, so an object never moves between visits. */
function hash01(text: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Turns active memories into the objects that grow in the valley. */
export function valleyObjectsFor(memories: MemoryRecord[], now: Date = new Date()): ValleyObject[] {
  const byKind = new Map<ValleyObjectKind, MemoryRecord[]>();
  for (const m of memories) {
    if (!m.isActive) continue;
    const kind = KIND_BY_CATEGORY[m.category] ?? 'lantern';
    const list = byKind.get(kind) ?? [];
    list.push(m);
    byKind.set(kind, list);
  }

  const objects: ValleyObject[] = [];
  for (const [kind, list] of byKind) {
    const newest = [...list]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, VALLEY_LIMITS[kind]);
    const zone = ZONES[kind];
    newest.forEach((m, i) => {
      // Spread objects across the zone in slots, with a little stable jitter.
      const slot = (i + hash01(m.id, 7) * 0.6) / newest.length;
      const x = zone.x[0] + (zone.x[1] - zone.x[0]) * slot;
      const z = zone.z[0] + (zone.z[1] - zone.z[0]) * hash01(m.id, 13);
      const ageDays = Math.max(0, (now.getTime() - Date.parse(m.createdAt)) / DAY_MS);
      objects.push({
        kind,
        memoryId: m.id,
        content: m.content,
        x,
        z,
        growth: Math.min(1, 0.45 + ageDays / 30),
      });
    });
  }
  return objects;
}

export const VALLEY_STRINGS: {
  seasons: Record<Season, LocalizedText>;
  times: Record<TimeOfDay, LocalizedText>;
  newroz: LocalizedText;
  hint: LocalizedText;
  memoryCardTitle: LocalizedText;
  close: LocalizedText;
} = {
  seasons: {
    spring: { ckb: 'بەهار', en: 'Spring' },
    summer: { ckb: 'هاوین', en: 'Summer' },
    autumn: { ckb: 'پاییز', en: 'Autumn' },
    winter: { ckb: 'زستان', en: 'Winter' },
  },
  times: {
    dawn: { ckb: 'بەرەبەیان', en: 'dawn' },
    day: { ckb: 'ڕۆژ', en: 'day' },
    dusk: { ckb: 'ئێوارە', en: 'evening' },
    night: { ckb: 'شەو', en: 'night' },
  },
  newroz: { ckb: 'نەورۆزت پیرۆز بێت', en: 'Happy Newroz' },
  hint: {
    ckb: 'دەست لە {name} بدە بۆ قسەکردن، یان دۆڵەکە بسووڕێنە',
    en: 'Tap {name} to talk, or drag to turn the valley',
  },
  memoryCardTitle: { ckb: 'لە یادەوەرییەکەوە ڕوا', en: 'Grew from a memory' },
  close: { ckb: 'داخستن', en: 'Close' },
};

// --- The valley as one state ---------------------------------------------------
//
// Being away never costs the user anything: nothing wilts or dims. The spirit
// keeps living its small life, and a return is a small celebration.

/** How the valley feels right now. Always a gentle, positive mood. */
export type ValleyMood = 'calm' | 'cosy' | 'sleepy' | 'glad' | 'festive';

export const VALLEY_MOOD_LABELS: Record<ValleyMood, LocalizedText> = {
  calm: { ckb: 'ئارام', en: 'calm' },
  cosy: { ckb: 'گەرم و خۆش', en: 'cosy' },
  sleepy: { ckb: 'خەواڵوو', en: 'sleepy' },
  glad: { ckb: 'دڵخۆش', en: 'glad' },
  festive: { ckb: 'جەژنانە', en: 'festive' },
};

/** YYYY-MM-DD on the calendar of the device (or Date) it runs on. */
export function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Whole calendar days between the last visit and now, or undefined with no last visit. */
export function daysAwaySince(lastVisit: Date | string | undefined | null, now: Date = new Date()): number | undefined {
  if (!lastVisit) return undefined;
  const last = typeof lastVisit === 'string' ? new Date(lastVisit) : lastVisit;
  if (Number.isNaN(last.getTime())) return undefined;
  const diff = Math.round((Date.parse(localDateKey(now)) - Date.parse(localDateKey(last))) / DAY_MS);
  return Math.max(0, diff);
}

/** Days away after which the valley welcomes the user back. Matches the chat prompt. */
export const WELCOME_BACK_AFTER_DAYS = 2;

export function valleyMoodFor(params: { time: TimeOfDay; newroz: boolean; daysAway?: number }): ValleyMood {
  if (params.newroz) return 'festive';
  if ((params.daysAway ?? 0) >= WELCOME_BACK_AFTER_DAYS) return 'glad';
  if (params.time === 'night') return 'sleepy';
  if (params.time === 'dusk') return 'cosy';
  return 'calm';
}

/** Small things the spirit did while the user was away. */
export const AWAY_ACTIVITIES: LocalizedText[] = [
  { ckb: 'چایەکەم بۆت گەرم ڕاگرت.', en: 'I kept the tea warm for you.' },
  { ckb: 'دارەکانی باخچەکەم ئاو دا.', en: 'I watered the trees in the garden.' },
  { ckb: 'شەوان ئەستێرەکانم دەژمارد.', en: 'I counted the stars at night.' },
  { ckb: 'لە کەناری ڕووبارەکە دانیشتم و گوێم لە ئاوەکە گرت.', en: 'I sat by the stream and listened to the water.' },
  { ckb: 'چەند بەردێکی جوانم لە ڕێگاکە کۆکردەوە.', en: 'I gathered a few pretty stones from the path.' },
  { ckb: 'فانۆسەکانم پاک کردەوە تا ڕووناکتر بن.', en: 'I cleaned the lanterns so they shine brighter.' },
  { ckb: 'گوێم لە بولبولێک گرت لەسەر دارەکە.', en: 'I listened to a nightingale in the tree.' },
  { ckb: 'بۆنی گوڵەکانم کرد و بیرم لە تۆ کردەوە.', en: 'I smelled the flowers and thought of you.' },
];

/** The same activity all day for the same date, so the valley and the chat agree. */
export function awayActivityFor(dateKey: string): LocalizedText {
  return AWAY_ACTIVITIES[Math.floor(hash01(dateKey, 31) * AWAY_ACTIVITIES.length)];
}

export interface Homecoming {
  daysAway: number;
  /** The spirit's greeting; after a long time away the lanterns are lit again. */
  greeting: LocalizedText;
  /** What the spirit did meanwhile. */
  activity: LocalizedText;
  /** True after a week or more: the scene can play the lantern relighting. */
  relightLanterns: boolean;
}

/** A warm return after WELCOME_BACK_AFTER_DAYS or more, else null. Never a reproach. */
export function homecomingFor(daysAway: number | undefined, now: Date = new Date()): Homecoming | null {
  if (daysAway === undefined || daysAway < WELCOME_BACK_AFTER_DAYS) return null;
  const long = daysAway >= 7;
  return {
    daysAway,
    greeting: long
      ? { ckb: 'بەخێربێیتەوە! فانۆسەکانم بۆت داگیرساندەوە.', en: 'Welcome back! I lit the lanterns again for you.' }
      : { ckb: 'بەخێربێیتەوە، دڵخۆشم کە گەڕایتەوە.', en: "Welcome back, I'm glad you're here." },
    activity: awayActivityFor(localDateKey(now)),
    relightLanterns: long,
  };
}

/** Everything the valley shows, from one place. */
export interface ValleyState {
  season: Season;
  timeOfDay: TimeOfDay;
  newroz: boolean;
  mood: ValleyMood;
  daysAway?: number;
  homecoming: Homecoming | null;
  objects: ValleyObject[];
  earned: DecorationId[];
  next: { rule: DecorationRule; have: number } | null;
}

export function buildValleyState(params: {
  memories: MemoryRecord[];
  stats: ValleyStats;
  /** When the user last opened the valley, if known. */
  lastVisitAt?: Date | string | null;
  now?: Date;
}): ValleyState {
  const now = params.now ?? new Date();
  const timeOfDay = timeOfDayFor(now);
  const newroz = isNewroz(now);
  const daysAway = daysAwaySince(params.lastVisitAt, now);
  return {
    season: seasonFor(now),
    timeOfDay,
    newroz,
    mood: valleyMoodFor({ time: timeOfDay, newroz, daysAway }),
    daysAway,
    homecoming: homecomingFor(daysAway, now),
    objects: valleyObjectsFor(params.memories, now),
    earned: earnedDecorations(params.stats),
    next: nextDecoration(params.stats),
  };
}
