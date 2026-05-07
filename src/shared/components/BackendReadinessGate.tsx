import React, { useEffect, useMemo, useState } from 'react';
import { getReleaseRegion } from '@shared/config/releaseRegion';

function resolveApiBaseUrl(): string {
  const fromEnv =
    (import.meta as any)?.env?.VITE_USER_API_BASE_URL ||
    (import.meta as any)?.env?.VITE_ADMIN_API_BASE_URL;
  if (fromEnv && typeof fromEnv === 'string') {
    return fromEnv.replace(/\/$/, '');
  }
  return '';
}

async function probeReady(): Promise<{ ok: boolean; message: string }> {
  try {
    const baseUrl = resolveApiBaseUrl();
    const response = await fetch(`${baseUrl}/readyz`, { method: 'GET' });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.ok === false) {
      return {
        ok: false,
        message: String(payload?.error || payload?.message || 'Backend services are not ready'),
      };
    }
    return { ok: true, message: '' };
  } catch {
    return {
      ok: false,
      message: 'Backend services are not reachable',
    };
  }
}

export const BackendReadinessGate: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [ready, setReady] = useState(true);
  const [message, setMessage] = useState('');
  const region = useMemo(() => getReleaseRegion(), []);

  useEffect(() => {
    let active = true;
    if (region !== 'cn') return undefined;

    const checkNow = async () => {
      const result = await probeReady();
      if (!active) return;
      setReady(result.ok);
      setMessage(result.message);
    };

    checkNow();
    const timer = window.setInterval(checkNow, 30_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [region]);

  return (
    <>
      {!ready ? (
        <div
          style={{
            position: 'fixed',
            top: 12,
            left: 12,
            right: 12,
            zIndex: 9999,
            borderRadius: 12,
            border: '1px solid rgba(255, 120, 120, 0.45)',
            background: 'rgba(38, 16, 16, 0.92)',
            color: '#ffd8d8',
            padding: '10px 14px',
            fontSize: 13,
            lineHeight: 1.45,
            textAlign: 'center',
          }}
        >
          <strong>后端服务未就绪</strong>
          <span style={{ marginLeft: 6 }}>Backend not ready.</span>
          <span style={{ marginLeft: 6, opacity: 0.9 }}>{message}</span>
        </div>
      ) : null}
      {children}
    </>
  );
};
