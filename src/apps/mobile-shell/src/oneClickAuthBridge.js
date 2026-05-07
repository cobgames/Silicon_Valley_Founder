async function signIn() {
  const plugin = globalThis?.Capacitor?.Plugins?.OneClickAuth;
  if (!plugin || typeof plugin.signIn !== 'function') {
    throw new Error('one-click plugin not available');
  }

  const result = await plugin.signIn();
  return {
    credentialToken: String(result?.credentialToken || ''),
    traceId: String(result?.traceId || ''),
    channel: 'ios',
  };
}

if (typeof window !== 'undefined') {
  window.SanctuaryOneClickBridge = {
    signIn,
  };
}

export const oneClickAuthBridge = {
  signIn,
};
