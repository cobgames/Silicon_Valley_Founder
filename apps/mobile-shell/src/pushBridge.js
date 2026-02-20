import { PushNotifications } from '@capacitor/push-notifications';

const API_BASE = process.env.VITE_USER_API_BASE_URL || 'http://127.0.0.1:8787';

async function registerTokenToServer({ userId, token }) {
  const response = await fetch(`${API_BASE}/api/mobile/push/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': userId,
    },
    body: JSON.stringify({
      token,
      platform: 'ios',
      deviceId: 'ios_shell',
      appVersion: '0.1.0',
      locale: 'zh-CN',
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Push register failed (${response.status})`);
  }

  return payload;
}

export async function initIosPush({ userId }) {
  if (!userId) return;

  await PushNotifications.requestPermissions();
  await PushNotifications.register();

  PushNotifications.addListener('registration', async (token) => {
    try {
      await registerTokenToServer({ userId, token: token.value });
    } catch (error) {
      console.warn('[pushBridge] failed to sync APNs token:', error);
    }
  });

  PushNotifications.addListener('registrationError', (error) => {
    console.warn('[pushBridge] registration error:', error);
  });
}

export async function unregisterIosPush({ userId, token }) {
  if (!userId) return;
  await fetch(`${API_BASE}/api/mobile/push/unregister`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': userId,
    },
    body: JSON.stringify({
      token,
      platform: 'ios',
      deviceId: 'ios_shell',
    }),
  });
}
