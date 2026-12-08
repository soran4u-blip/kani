import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

/**
 * Daily check-ins: the companion "messages first" through local notifications
 * scheduled on the phone, so no push server is needed. Each time the app opens
 * the next few days are scheduled again with fresh text.
 */

const CHANNEL_ID = 'checkins';
const DAYS_AHEAD = 3;

export const checkinsSupported = Platform.OS !== 'web';

if (checkinsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Asks for permission if needed; false when the user said no. */
export async function ensureCheckinPermission(): Promise<boolean> {
  if (!checkinsSupported) return false;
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

/**
 * Replaces the scheduled check-ins. `messageFor` gets each day (YYYY-MM-DD) and
 * returns the text for it, so the question changes from day to day.
 */
export async function scheduleCheckins(
  hour: number,
  messageFor: (day: string) => { title: string; body: string },
): Promise<void> {
  if (!checkinsSupported) return;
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
  if (!checkinsSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/** Calls `onOpen` when the user taps a check-in notification. */
export function onCheckinOpened(onOpen: () => void): () => void {
  if (!checkinsSupported) return () => undefined;
  const sub = Notifications.addNotificationResponseReceivedListener(() => onOpen());
  return () => sub.remove();
}
