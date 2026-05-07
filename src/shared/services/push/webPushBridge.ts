import { registerPushToken, unregisterPushToken } from '../api/endpoints';

function toUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function resolveDeviceId(): string {
  const nav = typeof navigator === 'undefined' ? null : navigator;
  if (!nav) return 'web_unknown';
  const ua = String(nav.userAgent || 'web');
  let hash = 0;
  for (let i = 0; i < ua.length; i += 1) {
    hash = (hash << 5) - hash + ua.charCodeAt(i);
    hash |= 0;
  }
  return `web_${Math.abs(hash)}`;
}

export async function registerWebPushIfPossible(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return;

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;

    const registration = await navigator.serviceWorker.register('/push-sw.js');

    const vapid = (import.meta as any)?.env?.VITE_WEB_PUSH_VAPID_PUBLIC_KEY;
    let token = '';

    if (vapid && registration.pushManager) {
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: toUint8Array(String(vapid)),
        }));
      token = JSON.stringify(subscription);
    } else {
      token = `web_sw:${registration.scope}:${Date.now()}`;
    }

    await registerPushToken({
      token,
      platform: 'web',
      deviceId: resolveDeviceId(),
      appVersion: 'web',
    });
  } catch (error) {
    console.warn('[webPushBridge] register failed:', error);
  }
}

export async function unregisterWebPushIfPossible(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;

  try {
    await unregisterPushToken({
      platform: 'web',
      deviceId: resolveDeviceId(),
    });
  } catch (error) {
    console.warn('[webPushBridge] unregister failed:', error);
  }
}
