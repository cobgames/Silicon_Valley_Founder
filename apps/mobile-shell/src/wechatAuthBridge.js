function getWechatPlugin() {
  const cordovaWechat = globalThis?.Wechat;
  if (cordovaWechat && typeof cordovaWechat.auth === 'function') {
    return cordovaWechat;
  }
  const capacitorPlugin = globalThis?.Capacitor?.Plugins?.Wechat;
  if (capacitorPlugin && typeof capacitorPlugin.auth === 'function') {
    return capacitorPlugin;
  }
  return null;
}

async function signIn(sdkPayload = {}) {
  const plugin = getWechatPlugin();
  if (!plugin) {
    throw new Error('wechat plugin not available');
  }

  const scope = String(sdkPayload?.scope || 'snsapi_userinfo');
  const state = String(sdkPayload?.state || `wx_state_${Date.now()}`);
  const traceId = String(sdkPayload?.traceId || `wx_trace_${Date.now()}`);

  return new Promise((resolve, reject) => {
    try {
      plugin.auth(
        scope,
        state,
        (response) => {
          const code = String(response?.code || '').trim();
          if (!code) {
            reject(new Error('wechat auth code missing'));
            return;
          }
          resolve({
            code,
            state: String(response?.state || state),
            traceId,
            channel: 'ios',
          });
        },
        (error) => {
          reject(error instanceof Error ? error : new Error(String(error || 'wechat auth failed')));
        }
      );
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error || 'wechat auth failed')));
    }
  });
}

if (typeof window !== 'undefined') {
  window.SanctuaryWechatBridge = {
    signIn,
  };
}

export const wechatAuthBridge = {
  signIn,
};
