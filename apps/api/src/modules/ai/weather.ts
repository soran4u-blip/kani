/**
 * Current weather where the user is, so the companion can mention it the way a
 * friend would. The app sends a coarse location only when the user has turned
 * on "weather where I am"; it is used for this lookup and never stored.
 *
 * Source: Open-Meteo (https://open-meteo.com), no API key. Its free tier is for
 * non-commercial use; a commercial launch needs their paid plan or another source.
 */

export interface UserLocation {
  /** Rounded to 0.1° (about 10 km), so the exact spot never leaves the request. */
  lat: number;
  lon: number;
}

export interface UserWeather {
  /** e.g. "light rain" */
  condition: string;
  /** °C, rounded. */
  temperature: number;
  feelsLike: number;
  isDay: boolean;
  windKmh: number;
}

const CACHE_MS = 30 * 60 * 1000;
const LOOKUP_TIMEOUT_MS = 3000;
const cache = new Map<string, { at: number; weather: UserWeather }>();

/** Parses "lat,lon" from the app; undefined if missing or not a place on Earth. */
export function parseUserLocation(value: unknown): UserLocation | undefined {
  if (typeof value !== 'string' || value.length > 40) return undefined;
  const match = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(value);
  if (!match) return undefined;
  const lat = Number(match[1]);
  const lon = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return undefined;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return undefined;
  return { lat: Math.round(lat * 10) / 10, lon: Math.round(lon * 10) / 10 };
}

/** WMO weather codes, as Open-Meteo reports them. */
export function describeWeatherCode(code: number): string {
  if (code === 0) return 'clear sky';
  if (code === 1) return 'mostly clear';
  if (code === 2) return 'partly cloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code === 61 || code === 80) return 'light rain';
  if (code === 63 || code === 81) return 'rain';
  if (code === 65 || code === 82) return 'heavy rain';
  if (code === 66 || code === 67) return 'freezing rain';
  if (code === 71 || code === 85) return 'light snow';
  if (code === 73) return 'snow';
  if (code === 75 || code === 86) return 'heavy snow';
  if (code === 77) return 'snow grains';
  if (code === 95) return 'thunderstorm';
  if (code === 96 || code === 99) return 'thunderstorm with hail';
  return 'unsettled weather';
}

/**
 * The weather now at the user's location, or undefined if it cannot be had
 * quickly. Never throws: a missing forecast must not hold up a reply.
 */
export async function weatherFor(location: UserLocation | undefined): Promise<UserWeather | undefined> {
  if (!location) return undefined;
  const key = `${location.lat},${location.lon}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.weather;

  try {
    const url =
      'https://api.open-meteo.com/v1/forecast' +
      `?latitude=${location.lat}&longitude=${location.lon}` +
      '&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m' +
      '&wind_speed_unit=kmh&timezone=auto';
    const res = await fetch(url, { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) });
    if (!res.ok) return cached?.weather;
    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        weather_code?: number;
        is_day?: number;
        wind_speed_10m?: number;
      };
    };
    const now = data.current;
    if (!now || typeof now.temperature_2m !== 'number' || typeof now.weather_code !== 'number') {
      return cached?.weather;
    }
    const weather: UserWeather = {
      condition: describeWeatherCode(now.weather_code),
      temperature: Math.round(now.temperature_2m),
      feelsLike: Math.round(now.apparent_temperature ?? now.temperature_2m),
      isDay: now.is_day !== 0,
      windKmh: Math.round(now.wind_speed_10m ?? 0),
    };
    if (cache.size > 2000) cache.clear();
    cache.set(key, { at: Date.now(), weather });
    return weather;
  } catch {
    return cached?.weather;
  }
}

/** One line for the companion's instructions. */
export function weatherLine(weather: UserWeather | undefined): string[] {
  if (!weather) return [];
  const feels =
    Math.abs(weather.feelsLike - weather.temperature) >= 3 ? `, feels like ${weather.feelsLike}°C` : '';
  const wind = weather.windKmh >= 30 ? `, windy (${weather.windKmh} km/h)` : '';
  return [
    `Real weather where the user is right now: ${weather.condition}, ${weather.temperature}°C${feels}${wind}.`,
    'You may mention it lightly when it fits (a greeting, plans to go out, how they feel), the way a friend would. Do not bring it up every message, and do not claim to know their exact place or the forecast beyond this.',
  ];
}
