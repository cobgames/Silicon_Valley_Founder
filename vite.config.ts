import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// 安全说明（ADR-0002）：
// 不要在这里通过 `define` 把任何 *_API_KEY 注入客户端 bundle。
// 客户端调用 AI 必须经过 admin-api 代理（/api/ai/*），由服务端持有真实 key。
// 浏览器侧只允许暴露 `VITE_*` 前缀的非敏感配置（区域、provider 类型等）。
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const apiProxyTarget = env.VITE_ADMIN_API_PROXY_TARGET || 'http://127.0.0.1:8787';
  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
        },
        '/healthz': {
          target: apiProxyTarget,
          changeOrigin: true,
        },
      },
    },
    plugins: [react()],
    build: {
      // Split heavy vendor deps into their own chunks so first-paint gets
      // them from cache after the first visit and per-game lazy chunks stay
      // small. Tweak as the dependency mix evolves.
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom'],
            'motion-vendor': ['framer-motion'],
            'icons-vendor': ['lucide-react'],
            'supabase-vendor': ['@supabase/supabase-js'],
            'state-vendor': ['zustand', 'zod'],
          },
        },
      },
      // Raise the warning threshold; the per-game lazy chunks are already
      // small. Main bundle size is monitored via PR CI.
      chunkSizeWarningLimit: 700,
    },
    resolve: {
      alias: {
        '@sanctuary/api-contract': path.resolve(__dirname, 'packages/api-contract/src/index.ts'),
        '@app': path.resolve(__dirname, 'src/apps'),
        '@shared': path.resolve(__dirname, 'src/shared'),
        '@domain': path.resolve(__dirname, 'src/domain'),
        '@projects': path.resolve(__dirname, 'src/projects'),
        '@content': path.resolve(__dirname, 'src/content'),
        '@core': path.resolve(__dirname, 'src/core'),
        '@': path.resolve(__dirname, 'src'),
      },
    },
  };
});
