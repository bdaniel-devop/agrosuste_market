import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        proxy: {
          '/api/paysuite': {
            target: 'https://paysuite.tech/api/v1',
            changeOrigin: true,
            secure: true,
            headers: {
              'Authorization': `Bearer ${env.PAYSUIT_API_KEY}`,
              'Accept': 'application/json',
            },
            rewrite: (path) => path.replace(/^\/api\/paysuite/, '')
          }
        }
      },
      plugins: [
        react(),
      ],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
