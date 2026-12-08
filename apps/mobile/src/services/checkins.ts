import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

/**
 * Daily check-ins: the companion "messages first" through local notifications
 * scheduled on the phone, or via the browser Notification API on web when the tab
 * is active.
 */

const CHANNEL_ID = 'checkins';
const DAYS_AHEAD = 3;

export const isWebNotificationsSupported =
  Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window;

export const checkinsSupported = Platform.OS !== 'web' || isWebNotificationsSupported;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

let webCheckinTimer: ReturnType<typeof setTimeout> | null = null;
const webOpenListeners = new Set<() => void>();

export function webNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isWebNotificationsSupported) return 'unsupported';
  return window.Notification.permission;
}

/** Asks for permission if needed; false when the user said no. */
export async function ensureCheckinPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    if (!isWebNotificationsSupported) return false;
    if (window.Notification.permission === 'granted') return true;
    if (window.Notification.permission === 'denied') return false;
    const res = await window.Notification.requestPermission();
    return res === 'granted';
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Local date as YYYY-MM-DD. */
export function localDay(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function showWebNotification(title: string, body: string) {
  if (!isWebNotificationsSupported || window.Notification.permission !== 'granted') return;
  try {
    const n = new window.Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag: 'hawre-checkin',
    });
    n.onclick = () => {
      window.focus();
      webOpenListeners.forEach((fn) => fn());
      n.close();
    };
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
    navigator.serviceWorker?.ready
      .then((reg) =>
        reg.showNotification(title, { body, icon: '/pwa-192x192.png', tag: 'hawre-checkin' }),
      )
      .catch(() => undefined);
  }
}

export async function sendTestCheckinNotification(
  title: string,
  body: string,
): Promise<boolean> {
  if (Platform.OS === 'web') {
    const ok = await ensureCheckinPermission();
    if (!ok) return false;
    showWebNotification(title, body);
    return true;
  }
  if (!(await ensureCheckinPermission())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { kind: 'checkin' } },
    trigger: null,
  });
  return true;
}

/**
 * Replaces the scheduled check-ins. `messageFor` gets each day (YYYY-MM-DD) and
 * returns the text for it, so the question changes from day to day.
 */
export async function scheduleCheckins(
  hour: number,
  messageFor: (day: string) => { title: string; body: string },
): Promise<void> {
  if (Platform.OS === 'web') {
    if (webCheckinTimer) {
      clearTimeout(webCheckinTimer);
      webCheckinTimer = null;
    }
    if (!isWebNotificationsSupported || window.Notification.permission !== 'granted') return;
    const now = new Date();
    let target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, 0, 0);
    if (target <= now) {
      target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hour, 0, 0);
    }
    const delayMs = target.getTime() - now.getTime();
    // Cap timer inside JS 32-bit setTimeout limit (~24.8 days; 24h is always safe)
    if (delayMs > 0 && delayMs <= 86_400_000 * 2) {
      const { title, body } = messageFor(localDay(target));
      webCheckinTimer = setTimeout(() => showWebNotification(title, body), delayMs);
    }
    return;
  }

  if (!(await Notifications.getPermissionsAsync()).granted) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily check-in',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = new Date();
  for (let i = 0; i < DAYS_AHEAD + 1; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, 0, 0);
    if (at <= now) continue;
    const { title, body } = messageFor(localDay(at));
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { kind: 'checkin' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: CHANNEL_ID,
      },
    });
  }
}

export async function cancelCheckins(): Promise<void> {
  if (Platform.OS === 'web') {
    if (webCheckinTimer) {
      clearTimeout(webCheckinTimer);
      webCheckinTimer = null;
    }
    return;
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/** Calls `onOpen` when the user taps a check-in notification. */
export function onCheckinOpened(onOpen: () => void): () => void {
  if (Platform.OS === 'web') {
    webOpenListeners.add(onOpen);
    return () => {
      webOpenListeners.delete(onOpen);
    };
  }
  const sub = Notifications.addNotificationResponseReceivedListener(() => onOpen());
  return () => sub.remove();
}
