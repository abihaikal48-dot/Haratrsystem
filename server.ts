import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));

// Seed master staff accounts non-destructively on startup
seedSupabaseMasterDataIfEmpty().catch(() => {});

// Unified API routes shared with Vercel Serverless Functions (/api/*)
app.get(['/healthz', '/_health', '/api/health'], (req, res) => handleHealth(req, res));
app.get('/api/db/status', (req, res) => handleDbStatus(req, res));
app.get('/api/db/version', (req, res) => handleDbVersion(req, res));
app.get('/api/db/init', (req, res) => handleDbInit(req, res));
app.post('/api/db/config', (req, res) => handleDbConfig(req, res));
app.post('/api/db/sync', (req, res) => handleDbSync(req, res));
app.post('/api/db/bootstrap', (req, res) => handleDbBootstrap(req, res));
app.post('/api/db/auto-provision', (req, res) => handleDbAutoProvision(req, res));
app.post('/api/auth/login', (req, res) => handleAuthLogin(req, res));
app.post('/api/auth/change-password', (req, res) => handleAuthChangePassword(req, res));
app.get('/api/auth/users', (req, res) => handleAuthUsersGet(req, res));
app.post('/api/auth/users', (req, res) => handleAuthUsersUpsert(req, res));
app.delete('/api/auth/users', (req, res) => handleAuthUsersDelete(req, res));
app.post('/api/sync/spreadsheet', (req, res) => handleSyncSpreadsheet(req, res));
app.post('/api/webhook/auto-sync', (req, res) => handleWebhookAutoSync(req, res));
app.get('/api/webhook/script', (req, res) => handleWebhookScript(req, res));
app.post('/api/gemini/advisor', (req, res) => handleGeminiAdvisor(req, res));
app.post('/api/gemini/training-plan', (req, res) => handleGeminiTrainingPlan(req, res));

// Serve frontend in production
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

app.get('*', (_req, res) => {
  const indexPath = path.join(distPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(200).send('HARA Chicken Trainer & Ops starting up...');
  }
});

const portNumber = Number(PORT) || 3000;
app.listen(portNumber, '0.0.0.0', () => {
  console.log(`Server listening on 0.0.0.0:${portNumber}`);
});
