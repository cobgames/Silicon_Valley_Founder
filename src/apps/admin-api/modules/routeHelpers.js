export function resolveUserId(req, sanitizeSegment) {
  const authUserId = req.auth?.userId;
  if (authUserId) {
    const safeFromAuth = sanitizeSegment(authUserId);
    if (safeFromAuth) return safeFromAuth;
  }

  const allowLegacy = String(process.env.AUTH_ALLOW_X_USER_ID_FALLBACK || '').trim() === 'true';
  if (!allowLegacy) {
    return 'guest_user';
  }

  const headerUserId = req.headers['x-user-id'];
  const queryUserId = req.query?.userId;
  const bodyUserId = req.body?.userId;
  const raw = Array.isArray(headerUserId)
    ? headerUserId[0]
    : headerUserId || queryUserId || bodyUserId || 'guest_user';
  const safe = sanitizeSegment(raw);
  return safe || 'guest_user';
}

export function resolveAuthContext(req, sanitizeSegment) {
  return {
    userId: resolveUserId(req, sanitizeSegment),
    region: String(req.auth?.region || 'global'),
    provider: String(req.auth?.provider || 'guest'),
    sessionId: String(req.auth?.sessionId || ''),
    isGuest: Boolean(req.auth?.isGuest || resolveUserId(req, sanitizeSegment) === 'guest_user'),
  };
}

export function resolveLocale(req) {
  const headerLang = req.headers['x-lang'];
  const queryLang = req.query?.lang;
  const bodyLang = req.body?.locale;
  const raw = Array.isArray(headerLang)
    ? headerLang[0]
    : headerLang || queryLang || bodyLang || 'zh-CN';
  const value = String(raw || '')
    .trim()
    .toLowerCase();
  if (value.startsWith('en')) return 'en-US';
  return 'zh-CN';
}

export function idempotencyKey(req, sanitizeSegment) {
  const headerKey = req.headers['idempotency-key'];
  const bodyKey = req.body?.idempotencyKey;
  const raw = Array.isArray(headerKey) ? headerKey[0] : headerKey || bodyKey || '';
  return sanitizeSegment(raw);
}

export function sendBadRequest(res, error) {
  res.status(400).json({
    ok: false,
    error: error instanceof Error ? error.message : String(error),
  });
}
