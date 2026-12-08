import type { Season, TimeOfDay } from '@kac/shared';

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
    ground: '#7EA85B',
    grassTint: '#99C26A',
    foliage: '#4E8744',
    foliageSecondary: '#6EA456',
    mountain: '#7E7A70',
    mountainFar: '#99978F',
    water: '#56A4C4',
    snowCaps: true,
    blossoms: true,
  },
  summer: {
    ground: '#9AA056',
    grassTint: '#B6B466',
    foliage: '#426E35',
    foliageSecondary: '#5D8A47',
    mountain: '#8A7E6A',
    mountainFar: '#A39886',
    water: '#4E9DBD',
    snowCaps: false,
    blossoms: false,
  },
  autumn: {
    ground: '#A4824E',
    grassTint: '#BF9656',
    foliage: '#C2672A',
    foliageSecondary: '#D9913B',
    mountain: '#7F6E5D',
    mountainFar: '#9B8A79',
    water: '#548CA3',
    snowCaps: false,
    blossoms: false,
  },
  winter: {
    ground: '#D6E0E4',
    grassTint: '#EAF0F2',
    foliage: '#385443',
    foliageSecondary: '#4E6B58',
    mountain: '#737B84',
    mountainFar: '#949CA4',
    water: '#9EC2D4',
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
    sky: '#F4C6A3',
    fog: '#F5D3B8',
    sunColor: '#FFC38A',
    sunIntensity: 1.5,
    rimColor: '#FFDDB5',
    ambient: 0.55,
    lightsOn: true,
    stars: false,
    fireflies: false,
  },
  day: {
    sky: '#BBDDF0',
    fog: '#CFE7F4',
    sunColor: '#FFF3DC',
    sunIntensity: 2.1,
    rimColor: '#D6ECFF',
    ambient: 0.72,
    lightsOn: false,
    stars: false,
    fireflies: false,
  },
  dusk: {
    sky: '#DE8F71',
    fog: '#E8A88D',
    sunColor: '#FF9862',
    sunIntensity: 1.45,
    rimColor: '#FFB68A',
    ambient: 0.5,
    lightsOn: true,
    stars: false,
    fireflies: true,
  },
  night: {
    sky: '#18243C',
    fog: '#1F2D49',
    sunColor: '#98B2FF',
    sunIntensity: 0.6,
    rimColor: '#6D8BD8',
    ambient: 0.34,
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
