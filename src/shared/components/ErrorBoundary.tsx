import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import * as Sentry from '@sentry/react';

interface Props {
  children: ReactNode;
  /**
   * Optional fallback. If a function, receives `(error, reset)` and renders a
   * recovery UI. If a ReactNode, rendered as-is. Default is a minimal English
   * + 中文 dual-language card with a "重新加载" button.
   */
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode);
  /** Optional name shown in Sentry / console for easier triage. */
  boundaryName?: string;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const tag = this.props.boundaryName || 'unknown';
    // Always log so devs can see it in console even without Sentry DSN set.
    console.error(`[ErrorBoundary:${tag}]`, error, info);
    Sentry.captureException(error, {
      tags: { boundary: tag },
      contexts: { react: { componentStack: info.componentStack ?? undefined } },
    });
  }

  reset = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    const { fallback } = this.props;
    if (typeof fallback === 'function') return fallback(error, this.reset);
    if (fallback !== undefined) return fallback;

    return (
      <div
        style={{
          padding: '32px',
          maxWidth: 480,
          margin: '15vh auto',
          borderRadius: 16,
          background: '#FDFCF8',
          color: '#4A453F',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          boxShadow: '0 12px 40px rgba(0,0,0,0.08)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
        <h2 style={{ fontWeight: 800, fontSize: 18, marginBottom: 8 }}>
          页面遇到错误 / Something went wrong
        </h2>
        <p style={{ fontSize: 13, color: '#7A736B', marginBottom: 20 }}>
          {error.message || 'Unexpected error'}
        </p>
        <button
          onClick={() => {
            this.reset();
            if (typeof window !== 'undefined') window.location.reload();
          }}
          style={{
            padding: '10px 24px',
            borderRadius: 999,
            border: 'none',
            background: '#A8E6CF',
            color: '#0F172A',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          重新加载 / Reload
        </button>
      </div>
    );
  }
}
