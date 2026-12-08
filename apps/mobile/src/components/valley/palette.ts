import type { Season, TimeOfDay } from '@kac/shared';

export interface ValleyPalette {
  sky: string;
  ground: string;
  grassTint: string;
  foliage: string;
  mountain: string;
  snowCaps: boolean;
  blossoms: boolean;
  sunColor: string;
  sunIntensity: number;
  ambient: number;
  /** Windows and lanterns glow when it is dark. */
  lightsOn: boolean;
  stars: boolean;
}

const SEASON: Record<Season, Pick<ValleyPalette, 'ground' | 'grassTint' | 'foliage' | 'mountain' | 'snowCaps' | 'blossoms'>> = {
  spring: { ground: '#7FA65A', grassTint: '#9CC46B', foliage: '#5E9447', mountain: '#8C8577', snowCaps: true, blossoms: true },
  summer: { ground: '#A7A45E', grassTint: '#C2B56E', foliage: '#4F7D3A', mountain: '#9A8B72', snowCaps: false, blossoms: false },
  autumn: { ground: '#A88A55', grassTint: '#C49A58', foliage: '#C9702E', mountain: '#8E7A64', snowCaps: false, blossoms: false },
  winter: { ground: '#DCE3E6', grassTint: '#EEF2F3', foliage: '#3F5E4A', mountain: '#7E848A', snowCaps: true, blossoms: false },
};

const TIME: Record<TimeOfDay, Pick<ValleyPalette, 'sky' | 'sunColor' | 'sunIntensity' | 'ambient' | 'lightsOn' | 'stars'>> = {
  dawn: { sky: '#F4C9A8', sunColor: '#FFC58F', sunIntensity: 1.4, ambient: 0.55, lightsOn: true, stars: false },
  day: { sky: '#BFE0F2', sunColor: '#FFF4E0', sunIntensity: 2.2, ambient: 0.75, lightsOn: false, stars: false },
  dusk: { sky: '#E59A7A', sunColor: '#FF9F6B', sunIntensity: 1.3, ambient: 0.5, lightsOn: true, stars: false },
  night: { sky: '#1E2A44', sunColor: '#9FB4FF', sunIntensity: 0.45, ambient: 0.3, lightsOn: true, stars: true },
};

export function paletteFor(season: Season, time: TimeOfDay): ValleyPalette {
  return { ...SEASON[season], ...TIME[time] };
}

/** The glow of the spirit's core for each mood — warmer, friendlier palette. */
export const MOOD_GLOW = {
  idle: '#F5C26B',      // soft gold
  speaking: '#FFD98A',  // bright warm
  listening: '#7ED9C4', // soft teal
  celebrate: '#FF9BB5', // soft pink
} as const;

export type SpiritMood = keyof typeof MOOD_GLOW;
