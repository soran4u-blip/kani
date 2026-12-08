import type { Season, TimeOfDay } from '@kac/shared';

/** Soft pastel clay: light, low-saturation colours and a warm cream haze. */
export interface ValleyPalette {
  sky: string;
  fog: string;
  ground: string;
  grassTint: string;
  foliage: string;
  foliageSecondary: string;
  mountain: string;
  mountainFar: string;
  water: string;
  snowCaps: boolean;
  blossoms: boolean;
  sunColor: string;
  sunIntensity: number;
  rimColor: string;
  ambient: number;
  /** Windows and lanterns glow when it is dark. */
  lightsOn: boolean;
  stars: boolean;
  fireflies: boolean;
}

const SEASON: Record<
  Season,
  Pick<
    ValleyPalette,
    'ground' | 'grassTint' | 'foliage' | 'foliageSecondary' | 'mountain' | 'mountainFar' | 'water' | 'snowCaps' | 'blossoms'
  >
> = {
  spring: {
    ground: '#9CC97F',
    grassTint: '#B4D98F',
    foliage: '#8DBE86',
    foliageSecondary: '#A6CF8F',
    mountain: '#B9A9B8',
    mountainFar: '#D3C6D2',
    water: '#9CD3E0',
    snowCaps: true,
    blossoms: true,
  },
  summer: {
    ground: '#C3C98A',
    grassTint: '#D5D89C',
    foliage: '#86B07A',
    foliageSecondary: '#A4C48A',
    mountain: '#C1AE9A',
    mountainFar: '#D8CABB',
    water: '#94CBDD',
    snowCaps: false,
    blossoms: false,
  },
  autumn: {
    ground: '#D2B48A',
    grassTint: '#E0C597',
    foliage: '#E39A6B',
    foliageSecondary: '#EDBE7D',
    mountain: '#B8A194',
    mountainFar: '#D2C0B5',
    water: '#9CC1CF',
    snowCaps: false,
    blossoms: false,
  },
  winter: {
    ground: '#E8EEF2',
    grassTint: '#F4F7F9',
    foliage: '#7FA28F',
    foliageSecondary: '#98B6A4',
    mountain: '#C2B6C9',
    mountainFar: '#DAD2E0',
    water: '#BAD7E3',
    snowCaps: true,
    blossoms: false,
  },
};

const TIME: Record<
  TimeOfDay,
  Pick<
    ValleyPalette,
    'sky' | 'fog' | 'sunColor' | 'sunIntensity' | 'rimColor' | 'ambient' | 'lightsOn' | 'stars' | 'fireflies'
  >
> = {
  dawn: {
    sky: '#F7D5C4',
    fog: '#F8E0D0',
    sunColor: '#FFD2A8',
    sunIntensity: 1.4,
    rimColor: '#FFE3C8',
    ambient: 0.65,
    lightsOn: true,
    stars: false,
    fireflies: false,
  },
  day: {
    sky: '#CFE6F2',
    fog: '#F3E9DE',
    sunColor: '#FFF4E2',
    sunIntensity: 1.9,
    rimColor: '#E3F0FF',
    ambient: 0.82,
    lightsOn: false,
    stars: false,
    fireflies: false,
  },
  dusk: {
    sky: '#EBB3A0',
    fog: '#F0C6B4',
    sunColor: '#FFB088',
    sunIntensity: 1.35,
    rimColor: '#FFC9A8',
    ambient: 0.6,
    lightsOn: true,
    stars: false,
    fireflies: true,
  },
  night: {
    sky: '#26304F',
    fog: '#2E3858',
    sunColor: '#A9BCFF',
    sunIntensity: 0.6,
    rimColor: '#8A9DE0',
    ambient: 0.42,
    lightsOn: true,
    stars: true,
    fireflies: true,
  },
};

export function paletteFor(season: Season, time: TimeOfDay): ValleyPalette {
  return { ...SEASON[season], ...TIME[time] };
}

/** The glow of the spirit's core for each mood — warmer, friendlier palette. */
export const MOOD_GLOW = {
  idle: '#F5C26B', // soft gold
  speaking: '#FFE08C', // bright warm
  listening: '#7ED9C4', // soft teal
  celebrate: '#FF9BB5', // soft pink
  thinking: '#B8A9F5', // soft starlight lavender
  sleepy: '#8FAFE8', // calm moonlight blue
} as const;

export type SpiritMood = keyof typeof MOOD_GLOW;
