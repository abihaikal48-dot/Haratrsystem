import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { seedSupabaseMasterDataIfEmpty, handleHealth } from './api/_lib/backend.ts';
import { dispatchApiRequest } from './api/_lib/router.ts';

dotenv.config({ override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '10mb' }));

  // Seed master staff accounts non-destructively on startup
  seedSupabaseMasterDataIfEmpty().catch(() => {});

  // Health probes
  app.get(['/healthz', '/_health'], (req, res) => handleHealth(req, res));

  // Single unified API router shared with Vercel Serverless Functions (/api/*)
  app.all('/api/*', (req, res) => {
    void dispatchApiRequest(req, res);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath, { maxAge: '7d' }));

    app.get('*', (_req, res) => {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(200).send('HARA Chicken Trainer & Ops starting up...');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HARA TROS Server listening on 0.0.0.0:${PORT} (${isProd ? 'production' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HARA TROS server:', err);
  process.exit(1);
});
