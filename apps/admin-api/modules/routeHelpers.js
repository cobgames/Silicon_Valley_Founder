export function resolveUserId(req, sanitizeSegment) {
  const headerUserId = req.headers['x-user-id'];
  const queryUserId = req.query?.userId;
  const bodyUserId = req.body?.userId;
  const raw = Array.isArray(headerUserId)
    ? headerUserId[0]
    : headerUserId || queryUserId || bodyUserId || 'guest_user';
  const safe = sanitizeSegment(raw);
  return safe || 'guest_user';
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
