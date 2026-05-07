// @ts-nocheck — TODO(adr-0011): incremental TS tightening, see ADR-0011 §C2
import express from 'express';
import { ensureUserRecord, now } from '../dataStore.js';
import {
  issueSessionTokens,
  revokeSession,
  rotateSessionWithRefreshToken,
  isSessionRevoked,
  verifyAccessToken,
} from './tokenService.js';
import { sendSmsCode, verifySmsCode } from './providers/smsProvider.js';
import { createWechatAuthUrl, verifyWechatCallback } from './providers/wechatProvider.js';
import { verifyAppleIdentity } from './providers/appleProvider.js';
import { exchangeSupabaseIdentity } from './providers/supabaseProvider.js';
import {
  signupWithEmailPassword,
  signinWithEmailPassword,
} from './providers/emailPasswordProvider.js';
import { createOneClickPreauth, verifyOneClickCredential } from './providers/oneClickProvider.js';

const CN_SUFFIX_FALLBACK = ['.cn', '.com.cn', '.cn.local'];
const ALLOW_X_USER_ID_FALLBACK =
  String(process.env.AUTH_ALLOW_X_USER_ID_FALLBACK || '').trim() === 'true';

function isProductionEnv() {
  return (
    String(process.env.NODE_ENV || '')
      .trim()
      .toLowerCase() === 'production'
  );
}

function isCnEmailTestEnabled() {
  if (isProductionEnv()) return false;
  return (
    String(process.env.AUTH_CN_EMAIL_TEST_LOGIN || '')
      .trim()
      .toLowerCase() === 'true'
  );
}

function isCnOneClickEnabled() {
  return (
    String(process.env.AUTH_CN_ONE_CLICK_ENABLED || '')
      .trim()
      .toLowerCase() === 'true'
  );
}

function isCnWechatEnabled() {
  const raw = String(process.env.AUTH_CN_WECHAT_ENABLED || '')
    .trim()
    .toLowerCase();
  if (!raw) return true;
  return raw === 'true';
}

function resolveClientIp(req) {
  const xfwd = req.headers['x-forwarded-for'];
  if (Array.isArray(xfwd) && xfwd.length > 0) {
    return String(xfwd[0]).split(',')[0].trim();
  }
  if (typeof xfwd === 'string' && xfwd) {
    return xfwd.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function normalizeRegion(input) {
  const value = String(input || '')
    .trim()
    .toLowerCase();
  if (!value) return null;
  if (value === 'cn' || value === 'china') return 'cn';
  if (value === 'global' || value === 'overseas' || value === 'intl') return 'global';
  return null;
}

function resolveCnHostSuffixes() {
  const raw = String(process.env.CN_HOST_SUFFIXES || '').trim();
  if (!raw) return CN_SUFFIX_FALLBACK;
  const parsed = raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .map((entry) => (entry.startsWith('.') ? entry : `.${entry}`));
  return parsed.length > 0 ? parsed : CN_SUFFIX_FALLBACK;
}

function resolveRequestRegion(req) {
  const headerRegion = normalizeRegion(req.headers['x-release-region']);
  if (headerRegion) return headerRegion;

  const envRegion = normalizeRegion(process.env.RELEASE_REGION);
  if (envRegion) return envRegion;

  const host = String(req.headers.host || '').toLowerCase();
  if (host) {
    const isCn = resolveCnHostSuffixes().some((suffix) => host.endsWith(suffix));
    if (isCn) return 'cn';
  }

  return 'global';
}

function resolvePlatform(req) {
  const fromHeader = String(req.headers['x-platform'] || '')
    .trim()
    .toLowerCase();
  if (fromHeader) return fromHeader;
  const ua = String(req.headers['user-agent'] || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  return 'web';
}

function parseBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return '';
  const value = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!value) return '';
  const matched = String(value).match(/^Bearer\s+(.+)$/i);
  return matched ? matched[1].trim() : '';
}

function normalizeAuthUser(rawUser, fallback = {}) {
  const nowIso = new Date().toISOString();
  return {
    id: String(rawUser?.id || rawUser?.userId || fallback.id || '').trim(),
    email: rawUser?.email || fallback.email || null,
    phone: rawUser?.phone || fallback.phone || null,
    displayName: String(
      rawUser?.displayName ||
        fallback.displayName ||
        rawUser?.username ||
        fallback.phone ||
        fallback.email ||
        'creator',
    ),
    provider: String(rawUser?.provider || fallback.provider || 'sms'),
    region: String(rawUser?.region || fallback.region || 'cn'),
    created_at: String(rawUser?.created_at || fallback.created_at || nowIso),
    updated_at: String(rawUser?.updated_at || nowIso),
  };
}

function buildAuthConfig(region, platform) {
  const isCn = region === 'cn';
  const isIos = platform === 'ios';
  const emailTestEnabled = isCn && isCnEmailTestEnabled();
  const oneClickEnabled = isCn && isCnOneClickEnabled();
  const wechatEnabled = isCn && isCnWechatEnabled();
  return {
    region,
    methods: {
      emailPassword: !isCn || emailTestEnabled,
      sms: isCn,
      wechat: wechatEnabled,
      apple: isCn && isIos,
      oneClick: oneClickEnabled,
    },
    hints: {
      smsCountryCode: '+86',
      wechatEnabledOnH5: wechatEnabled,
      appleEnabledOnIos: isCn,
      wechatMode: 'adaptive',
      emailTestOnly: emailTestEnabled,
      oneClickEnabledOnH5: oneClickEnabled,
      oneClickEnabledOnIos: oneClickEnabled,
    },
  };
}

function openAuthPath(pathname = '') {
  const value = String(pathname || '');
  return [
    '/auth/config',
    '/auth/email/signup',
    '/auth/email/signin',
    '/auth/sms/send',
    '/auth/sms/verify',
    '/auth/oneclick/preauth',
    '/auth/oneclick/verify',
    '/auth/wechat/url',
    '/auth/wechat/callback',
    '/auth/apple/verify',
    '/auth/supabase/exchange',
    '/auth/refresh',
  ].includes(value);
}

function openUnauthPath(req) {
  const path = String(req.path || '');
  if (openAuthPath(path)) return true;
  if (String(req.baseUrl || '').includes('/api/web') && path === '/wallet/pay/notify') {
    return true;
  }
  return false;
}

function ensureAuthenticated(req) {
  if (!req.auth || req.auth.userId === 'guest_user') {
    throw new Error('Authentication required');
  }
}

function resolveCompatUserId(req, sanitizeSegment) {
  const headerUserId = req.headers['x-user-id'];
  const queryUserId = req.query?.userId;
  const bodyUserId = req.body?.userId;
  const raw = Array.isArray(headerUserId)
    ? headerUserId[0]
    : headerUserId || queryUserId || bodyUserId || 'guest_user';
  return sanitizeSegment(raw) || 'guest_user';
}

export function createAuthMiddleware(ctx) {
  return async (req, res, next) => {
    try {
      if (req.method === 'OPTIONS') return next();
      const region = resolveRequestRegion(req);
      const token = parseBearerToken(req);

      if (token) {
        const payload = verifyAccessToken(token);
        const revoked = await isSessionRevoked(ctx.cache, String(payload.sid || ''));
        if (revoked) {
          throw new Error('session revoked');
        }
        req.auth = {
          userId: String(payload.sub || ''),
          sessionId: String(payload.sid || ''),
          provider: String(payload.provider || 'sms'),
          region: String(payload.region || region),
          displayName: payload.displayName || null,
          phone: payload.phone || null,
          email: payload.email || null,
          isGuest: false,
        };
        return next();
      }

      if (ALLOW_X_USER_ID_FALLBACK) {
        const compatUserId = resolveCompatUserId(req, ctx.sanitizeSegment);
        req.auth = {
          userId: compatUserId,
          sessionId: '',
          provider: 'legacy',
          region,
          displayName: null,
          phone: null,
          email: null,
          isGuest: compatUserId === 'guest_user',
        };
        return next();
      }

      req.auth = {
        userId: 'guest_user',
        sessionId: '',
        provider: 'guest',
        region,
        displayName: null,
        phone: null,
        email: null,
        isGuest: true,
      };

      if (req.method !== 'GET' && !openUnauthPath(req)) {
        return res.status(401).json({ ok: false, error: 'Authentication required' });
      }
      return next();
    } catch (error) {
      return res.status(401).json({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };
}

export function registerAuthRoutes(app, ctx) {
  const router = express.Router();

  router.get('/auth/config', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      const platform = resolvePlatform(req);
      res.json({
        ok: true,
        config: buildAuthConfig(region, platform),
      });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/email/signup', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('email signup is only available in cn region');
      if (!isCnEmailTestEnabled()) throw new Error('email test login is disabled');
      const user = await signupWithEmailPassword({
        repository: ctx.repository,
        cache: ctx.cache,
        email: req.body?.email,
        password: req.body?.password,
        clientIp: resolveClientIp(req),
      });
      const payload = await issueSessionTokens({
        repository: ctx.repository,
        cache: ctx.cache,
        userProfile: user,
        provider: 'email_test',
        region: 'cn',
        auditAction: 'email_test_signup',
      });
      res.json({ ok: true, user, ...payload });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/email/signin', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('email signin is only available in cn region');
      if (!isCnEmailTestEnabled()) throw new Error('email test login is disabled');
      const user = await signinWithEmailPassword({
        repository: ctx.repository,
        cache: ctx.cache,
        email: req.body?.email,
        password: req.body?.password,
      });
      const payload = await issueSessionTokens({
        repository: ctx.repository,
        cache: ctx.cache,
        userProfile: user,
        provider: 'email_test',
        region: 'cn',
        auditAction: 'email_test_signin',
      });
      res.json({ ok: true, user, ...payload });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/sms/send', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('SMS auth is not available in global region');
      const data = await sendSmsCode({
        repository: ctx.repository,
        cache: ctx.cache,
        phone: req.body?.phone,
      });
      res.json({ ok: true, data });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/oneclick/preauth', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('one-click auth is not available in global region');
      if (!isCnOneClickEnabled()) throw new Error('one-click auth is disabled');
      const data = await createOneClickPreauth({
        cache: ctx.cache,
        channel: req.body?.channel,
      });
      res.json({ ok: true, data });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/oneclick/verify', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('one-click auth is not available in global region');
      if (!isCnOneClickEnabled()) throw new Error('one-click auth is disabled');
      const user = await verifyOneClickCredential({
        repository: ctx.repository,
        cache: ctx.cache,
        credentialToken: req.body?.credentialToken,
        traceId: req.body?.traceId,
        channel: req.body?.channel,
      });
      const payload = await issueSessionTokens({
        repository: ctx.repository,
        cache: ctx.cache,
        userProfile: user,
        provider: 'one_click',
        region: 'cn',
        auditAction: 'oneclick_signin',
      });
      res.json({ ok: true, ...payload });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/sms/verify', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('SMS auth is not available in global region');
      const user = await verifySmsCode({
        repository: ctx.repository,
        cache: ctx.cache,
        phone: req.body?.phone,
        code: req.body?.code,
      });
      const payload = await issueSessionTokens({
        repository: ctx.repository,
        cache: ctx.cache,
        userProfile: user,
        provider: 'sms',
        region: 'cn',
        auditAction: 'sms_signin',
      });
      res.json({ ok: true, ...payload });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.get('/auth/wechat/url', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('WeChat auth is not available in global region');
      if (!isCnWechatEnabled()) throw new Error('WeChat auth is disabled');
      const data = await createWechatAuthUrl({
        repository: ctx.repository,
        redirectUri: req.query?.redirectUri,
        channel: req.query?.channel,
        userAgent: req.headers['user-agent'],
      });
      res.json({ ok: true, data });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/wechat/callback', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('WeChat auth is not available in global region');
      if (!isCnWechatEnabled()) throw new Error('WeChat auth is disabled');
      const user = await verifyWechatCallback({
        repository: ctx.repository,
        code: req.body?.code,
        state: req.body?.state,
        channel: req.body?.channel,
        traceId: req.body?.traceId,
      });
      const payload = await issueSessionTokens({
        repository: ctx.repository,
        cache: ctx.cache,
        userProfile: user,
        provider: 'wechat',
        region: 'cn',
        auditAction: 'wechat_signin',
      });
      res.json({ ok: true, ...payload });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/apple/verify', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'cn') throw new Error('Apple auth is not available in global region');
      const user = await verifyAppleIdentity({
        repository: ctx.repository,
        identityToken: req.body?.identityToken,
        authorizationCode: req.body?.authorizationCode,
      });
      const payload = await issueSessionTokens({
        repository: ctx.repository,
        cache: ctx.cache,
        userProfile: user,
        provider: 'apple',
        region: 'cn',
        auditAction: 'apple_signin',
      });
      res.json({ ok: true, ...payload });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/supabase/exchange', async (req, res) => {
    try {
      const region = resolveRequestRegion(req);
      if (region !== 'global')
        throw new Error('Supabase exchange is only available in global region');
      const user = await exchangeSupabaseIdentity({
        repository: ctx.repository,
        accessToken: req.body?.accessToken,
      });
      const payload = await issueSessionTokens({
        repository: ctx.repository,
        cache: ctx.cache,
        userProfile: user,
        provider: 'supabase',
        region: 'global',
        auditAction: 'supabase_exchange_signin',
      });
      res.json({ ok: true, ...payload });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/refresh', async (req, res) => {
    try {
      const refreshToken = String(req.body?.refreshToken || '').trim();
      if (!refreshToken) throw new Error('refreshToken is required');
      const payload = await rotateSessionWithRefreshToken({
        repository: ctx.repository,
        refreshToken,
      });
      res.json({ ok: true, ...payload });
    } catch (error) {
      res
        .status(401)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.post('/auth/logout', async (req, res) => {
    try {
      await revokeSession({
        repository: ctx.repository,
        cache: ctx.cache,
        sessionId: req.auth?.sessionId,
        refreshToken: req.body?.refreshToken,
      });
      res.json({ ok: true });
    } catch (error) {
      res
        .status(400)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  router.get('/auth/me', async (req, res) => {
    try {
      if (!req.auth || req.auth.userId === 'guest_user') {
        return res.json({ ok: true, user: null });
      }
      ensureAuthenticated(req);

      const user = await ctx.repository.write((db) => {
        const record = ensureUserRecord(db, req.auth.userId);
        record.displayName =
          req.auth.displayName || record.displayName || `creator_${req.auth.userId.slice(0, 6)}`;
        if (req.auth.phone) record.phone = req.auth.phone;
        if (req.auth.email) record.email = req.auth.email;
        record.provider = req.auth.provider || record.provider || 'sms';
        record.region = req.auth.region || record.region || 'cn';
        record.updatedAt = now();
        return normalizeAuthUser({
          id: req.auth.userId,
          email: record.email || null,
          phone: record.phone || null,
          displayName: record.displayName,
          provider: record.provider,
          region: record.region,
          created_at: new Date(record.createdAt || now()).toISOString(),
          updated_at: new Date(record.updatedAt || now()).toISOString(),
        });
      });

      return res.json({ ok: true, user });
    } catch (error) {
      return res
        .status(401)
        .json({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.use('/api/mobile', router);
}
