import { SignInWithApple } from '@capacitor-community/apple-sign-in';

async function signIn() {
  const response = await SignInWithApple.authorize({
    scopes: 'email name',
    state: `sanctuary_${Date.now()}`,
  });

  return {
    identityToken: response?.response?.identityToken || response?.identityToken || '',
    authorizationCode: response?.response?.authorizationCode || response?.authorizationCode || '',
    user: response?.response?.user || response?.user || null,
  };
}

if (typeof window !== 'undefined') {
  window.SanctuaryAppleAuthBridge = {
    signIn,
  };
}

export const appleAuthBridge = {
  signIn,
};
