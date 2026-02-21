import { makeId, now } from '../../dataStore.js';

function ensureWechatState(db) {
  db.auth = db.auth && typeof db.auth === 'object' ? db.auth : {};
  db.auth.wechatStates = db.auth.wechatStates && typeof db.auth.wechatStates === 'object' ? db.auth.wechatStates : {};
  db.auth.auditLogs = db.auth.auditLogs && typeof db.auth.auditLogs === 'object' ? db.auth.auditLogs : {};
}

export async function createWechatAuthUrl({ repository, redirectUri }) {
  const state = makeId('wx_state');

  await repository.write((db) => {
    ensureWechatState(db);
    db.auth.wechatStates[state] = {
      state,
      redirectUri: String(redirectUri || ''),
      createdAt: now(),
      expiresAt: now() + 5 * 60 * 1000,
      used: false,
    };
  });

  const appId = String(process.env.WECHAT_APP_ID || 'mock_wx_app');
  const callback = encodeURIComponent(String(redirectUri || 'https://example.com/auth/wechat/callback'));
  const url = `https://open.weixin.qq.com/connect/qrconnect?appid=${encodeURIComponent(appId)}&redirect_uri=${callback}&response_type=code&scope=snsapi_login&state=${state}`;

  return { url, state };
}

export async function verifyWechatCallback({ repository, code, state }) {
  const normalizedCode = String(code || '').trim();
  const normalizedState = String(state || '').trim();
  if (!normalizedCode) throw new Error('code is required');
  if (!normalizedState) throw new Error('state is required');

  const user = await repository.write((db) => {
    ensureWechatState(db);
    const stateRecord = db.auth.wechatStates[normalizedState];
    if (!stateRecord) throw new Error('invalid state');
    if (stateRecord.used) throw new Error('state already used');
    if (Number(stateRecord.expiresAt || 0) <= now()) throw new Error('state expired');
    stateRecord.used = true;

    const wechatOpenId = `wx_${normalizedCode.slice(-12)}`;
    const userId = `cn_${wechatOpenId}`;
    db.users = db.users && typeof db.users === 'object' ? db.users : {};
    const existing = db.users[userId] || {};
    const profile = {
      ...existing,
      userId,
      displayName: existing.displayName || `微信用户${wechatOpenId.slice(-4)}`,
      phone: existing.phone || null,
      email: existing.email || null,
      provider: 'wechat',
      region: 'cn',
      wechatOpenId,
      createdAt: existing.createdAt || now(),
      updatedAt: now(),
    };
    db.users[userId] = profile;

    const auditId = makeId('audit');
    db.auth.auditLogs[auditId] = {
      id: auditId,
      action: 'wechat_callback',
      userId,
      wechatOpenId,
      createdAt: now(),
    };

    return {
      id: userId,
      displayName: profile.displayName,
      provider: 'wechat',
      region: 'cn',
      created_at: new Date(profile.createdAt).toISOString(),
      updated_at: new Date(profile.updatedAt).toISOString(),
    };
  });

  return user;
}
