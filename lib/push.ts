import { useEffect } from 'react';
import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import { router } from 'expo-router';
import { api } from './api';
import i18n from './i18n';

// Phone-app notifications for workers ("New work assigned", reminders). The backend sends them
// through Firebase Cloud Messaging straight to this phone's FCM token (backend/src/push.js).
//
// Expo Go can't receive them (removed from Expo Go in SDK 53), so there this module does nothing
// and expo-notifications isn't even loaded; the APK built by CI gets them. The APK also needs
// google-services.json from the Firebase project (app.json android.googleServicesFile).

type NotificationsModule = typeof import('expo-notifications');
// Expo's own check (expo-constants' executionEnvironment no longer says "storeClient" in Expo Go 58)
const inExpoGo = isRunningInExpoGo();
const Notifications: NotificationsModule | null =
  Platform.OS === 'android' && !inExpoGo ? (require('expo-notifications') as NotificationsModule) : null;

// Same id the backend puts in each message (channelId)
const CHANNEL_ID = 'work';
let registeredToken: string | null = null;
let registering: Promise<void> | null = null;

if (Notifications) {
  // Show the notification even while the app is open
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel(N: NotificationsModule) {
  await N.setNotificationChannelAsync(CHANNEL_ID, {
    name: i18n.t('common:notifications.channelName'),
    description: i18n.t('common:notifications.channelDescription'),
    importance: N.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 150, 250],
    lightColor: '#1B6B3A',
  });
}

async function register(N: NotificationsModule) {
  await ensureChannel(N);
  let { status } = await N.getPermissionsAsync();
  // Android 13+ asks once; older Android allows notifications by default
  if (status !== 'granted') status = (await N.requestPermissionsAsync()).status;
  if (status !== 'granted') return;
  const { data: token } = await N.getDevicePushTokenAsync();
  if (typeof token !== 'string' || !token) return;
  await api.post('/users/me/push-token', { token, platform: 'android', language: i18n.language.split('-')[0] });
  registeredToken = token;
}

/** Register this phone for app notifications. Safe to call often; never throws. */
export function registerForPush(): Promise<void> {
  const N = Notifications;
  if (!N) return Promise.resolve();
  if (!registering) {
    registering = register(N)
      .catch((err) => {
        // e.g. no google-services.json in this build, or offline: notifications just stay off
        if (__DEV__) console.warn('Push registration skipped:', err?.message ?? err);
      })
      .finally(() => {
        registering = null;
      });
  }
  return registering;
}

/** Stop notifications to this phone. Call while still signed in (before the token is cleared). */
export async function unregisterPush(): Promise<void> {
  const token = registeredToken;
  registeredToken = null;
  if (!token) return;
  try {
    await api.delete('/users/me/push-token', { data: { token }, timeout: 5000 });
  } catch {
    // Signing out must not wait on the network; the server also drops tokens that stop working
  }
}

if (Notifications) {
  // FCM can replace a phone's token; tell the server about the new one
  Notifications.addPushTokenListener(() => {
    if (registeredToken) registerForPush();
  });
  // Notification text follows the app language
  i18n.on('languageChanged', () => {
    if (registeredToken) registerForPush();
  });
}

/**
 * Open the complaint when a notification is tapped, including one that started the app.
 * `ready` should be true once the app can navigate (signed in, past the launch screen).
 */
export function useOpenNotificationTaps(ready: boolean) {
  useEffect(() => {
    const N = Notifications;
    if (!N || !ready) return;
    const open = (response: import('expo-notifications').NotificationResponse | null) => {
      const id = response?.notification.request.content.data?.complaintId;
      if (typeof id === 'string' && id) {
        N.clearLastNotificationResponse();
        router.push(`/complaint/${id}`);
      }
    };
    open(N.getLastNotificationResponse());
    const sub = N.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [ready]);
}
