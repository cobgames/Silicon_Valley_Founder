const API_BASE = process.env.VITE_USER_API_BASE_URL || 'http://127.0.0.1:8787';

export async function verifyIapAndCreditWallet({
  userId,
  accessToken,
  transactionId,
  productId,
  productType,
  tier,
  sparks,
  days,
}) {
  const response = await fetch(`${API_BASE}/api/mobile/wallet/iap/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : { 'x-user-id': userId }),
      'idempotency-key': `ios_${transactionId}`,
    },
    body: JSON.stringify({
      transactionId,
      productId,
      productType,
      tier,
      sparks,
      days,
    }),
  });

  const payload = await response.json();
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `IAP verify failed (${response.status})`);
  }
  return payload;
}
