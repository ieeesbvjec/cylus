import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  server: mode === 'development' ? {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:15001/demo-cylus/asia-south1/api',
        changeOrigin: true,
      },
    },
  } : undefined,
}));
