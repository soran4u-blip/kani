import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Coarse location for "weather where I am". Off until the user turns it on.
 * The position is rounded to 0.1° (about 10 km) on the device, kept only here,
 * and sent with requests so the companion can know the weather. The server
 * looks the weather up and does not store the location.
 */

const ENABLED_KEY = 'kac.weather.enabled';
const COORDS_KEY = 'kac.weather.coords';
/** How old a saved position may be before it is refreshed. */
const REFRESH_MS = 60 * 60 * 1000;

interface SavedCoords {
  value: string;
  at: number;
}

let current: string | undefined;

/** "lat,lon" to send with requests, or undefined when weather is off. */
export function weatherLocation(): string | undefined {
  return current;
}

const round = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

/** Asks for permission if needed; returns "lat,lon" or null if refused or unavailable. */
async function readPosition(): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return null;
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(`${round(pos.coords.latitude)},${round(pos.coords.longitude)}`),
        () => resolve(null),
        { enableHighAccuracy: false, timeout: 15000, maximumAge: REFRESH_MS },
      );
    });
  }
  try {
    // Loaded lazily: an app build made before this module was added has no native part.
    const Location = await import('expo-location');
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: REFRESH_MS })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Lowest }));
    return `${round(pos.coords.latitude)},${round(pos.coords.longitude)}`;
  } catch {
    return null;
  }
}

async function refresh(): Promise<boolean> {
  const value = await readPosition();
  if (!value) return false;
  current = value;
  const saved: SavedCoords = { value, at: Date.now() };
  await AsyncStorage.setItem(COORDS_KEY, JSON.stringify(saved)).catch(() => undefined);
  return true;
}

/** Whether the user has turned weather on. Restores the saved position and refreshes it if old. */
export async function loadWeatherSetting(): Promise<boolean> {
  const [[, enabled], [, savedRaw]] = await AsyncStorage.multiGet([ENABLED_KEY, COORDS_KEY]);
  if (enabled !== '1') return false;
  let stale = true;
  if (savedRaw) {
    try {
      const saved = JSON.parse(savedRaw) as SavedCoords;
      current = saved.value;
      stale = Date.now() - saved.at > REFRESH_MS;
    } catch {
      // ignore a corrupt cache
    }
  }
  if (stale) void refresh();
  return true;
}

/**
 * Turns weather on (asking for location permission) or off. Returns the new
 * setting: false if the user refused or the device could not give a position.
 */
export async function setWeatherEnabled(enabled: boolean): Promise<boolean> {
  if (!enabled) {
    current = undefined;
    await AsyncStorage.multiRemove([ENABLED_KEY, COORDS_KEY]).catch(() => undefined);
    return false;
  }
  const ok = await refresh();
  if (!ok) return false;
  await AsyncStorage.setItem(ENABLED_KEY, '1').catch(() => undefined);
  return true;
}
