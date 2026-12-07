import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import dotenv from 'dotenv';
import {
  seedSupabaseMasterDataIfEmpty,
  handleHealth,
  handleDbStatus,
  handleDbVersion,
  handleDbInit,
  handleDbConfig,
  handleDbSync,
  handleDbBootstrap,
  handleDbAutoProvision,
  handleAuthLogin,
  handleAuthChangePassword,
  handleAuthUsersGet,
  handleAuthUsersUpsert,
  handleAuthUsersDelete,
  handleSyncSpreadsheet,
  handleWebhookAutoSync,
  handleWebhookScript,
  handleGeminiAdvisor,
  handleGeminiTrainingPlan,
} from './api/_lib/backend.ts';

dotenv.config({ override: true });

seedSupabaseMasterDataIfEmpty().catch(() => {});

function haraSupabaseBackendPlugin(): Plugin {
  return {
    name: 'hara-supabase-backend-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          return next();
        }

        const origin = req.headers.origin;
        const host = req.headers['x-forwarded-host'] || req.headers.host;
        if (origin && host && (origin === `https://${host}` || origin === `http://${host}`)) {
          res.setHeader('Access-Control-Allow-Origin', origin);
          res.setHeader('Vary', 'Origin');
        }
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }

        const urlPath = (req.url || '').split('?')[0].replace(/\/+$/, '');

        if (urlPath === '/api/health' && req.method === 'GET') return handleHealth(req, res);
        if (urlPath === '/api/db/status' && req.method === 'GET') return handleDbStatus(req, res);
        if (urlPath === '/api/db/version' && req.method === 'GET') return handleDbVersion(req, res);
        if (urlPath === '/api/db/init' && req.method === 'GET') return handleDbInit(req, res);
        if (urlPath === '/api/db/config' && req.method === 'POST') return handleDbConfig(req, res);
        if (urlPath === '/api/db/sync' && req.method === 'POST') return handleDbSync(req, res);
        if (urlPath === '/api/db/bootstrap' && req.method === 'POST') return handleDbBootstrap(req, res);
        if (urlPath === '/api/db/auto-provision' && req.method === 'POST') return handleDbAutoProvision(req, res);
        if (urlPath === '/api/auth/login' && req.method === 'POST') return handleAuthLogin(req, res);
        if (urlPath === '/api/auth/change-password' && req.method === 'POST') return handleAuthChangePassword(req, res);
        if (urlPath === '/api/auth/users' && req.method === 'GET') return handleAuthUsersGet(req, res);
        if (urlPath === '/api/auth/users' && req.method === 'POST') return handleAuthUsersUpsert(req, res);
        if (urlPath === '/api/auth/users' && req.method === 'DELETE') return handleAuthUsersDelete(req, res);
        if (urlPath === '/api/sync/spreadsheet' && req.method === 'POST') return handleSyncSpreadsheet(req, res);
        if (urlPath === '/api/webhook/auto-sync' && req.method === 'POST') return handleWebhookAutoSync(req, res);
        if (urlPath === '/api/webhook/script' && req.method === 'GET') return handleWebhookScript(req, res);
        if (urlPath === '/api/gemini/advisor' && req.method === 'POST') return handleGeminiAdvisor(req, res);
        if (urlPath === '/api/gemini/training-plan' && req.method === 'POST') return handleGeminiTrainingPlan(req, res);

        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Endpoint not found' }));
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      haraSupabaseBackendPlugin(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'pwa-192x192.png',
          'apple-touch-icon.png',
          'assets/aistudio/1795675357234_eb3f1540.jpg',
        ],
        manifest: {
          id: '/',
          name: 'Hara TROS — Trainer & Ops',
          short_name: 'Hara TROS',
          description:
            'Platform Pelatihan, Kurikulum Onboarding & Evaluasi Operasional Outlet Hara Chicken',
          theme_color: '#96171B',
          background_color: '#F8FAFC',
          display: 'standalone',
          orientation: 'portrait-primary',
          scope: '/',
          start_url: '/',
          lang: 'id',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
          navigateFallbackDenylist: [/^\/api\//],
          runtimeCaching: [
            {
              urlPattern: /^\/api\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
    },
  };
});
