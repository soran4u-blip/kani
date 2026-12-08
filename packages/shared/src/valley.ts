import type { LocalizedText, MemoryRecord } from './types.js';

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

/** Where each kind of object may stand: a garden for trees, a path for stones, and so on. */
const ZONES: Record<ValleyObjectKind, { x: [number, number]; z: [number, number] }> = {
  tree: { x: [-3.4, -1.2], z: [1.0, 3.0] },
  flowers: { x: [1.2, 3.4], z: [1.0, 3.0] },
  stone: { x: [-0.9, 0.9], z: [2.2, 3.8] },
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
