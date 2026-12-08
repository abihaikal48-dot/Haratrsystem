import {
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
  sendJson,
} from './_lib/backend.js';

function extractApiRoute(req: any): string {
  // 1. Prefer explicit query param injected by vercel.json rewrite (/api/index?__route=...)
  if (req?.query?.__route) {
    const raw = Array.isArray(req.query.__route)
      ? req.query.__route.join('/')
      : String(req.query.__route);
    return raw.replace(/^\/+|\/+$/g, '');
  }

  // 2. Fallback to parsing req.url (supports direct calls and non-rewritten paths)
  try {
    const parsed = new URL(String(req?.url || '/'), 'http://localhost');
    const qRoute = parsed.searchParams.get('__route');
    if (qRoute) {
      return qRoute.replace(/^\/+|\/+$/g, '');
    }
    return parsed.pathname
      .replace(/^\/api\/?/, '')
      .replace(/^index\/?/, '')
      .replace(/^\/+|\/+$/g, '');
  } catch {
    return '';
  }
}

export default async function handler(req: any, res: any) {
  const origin = req?.headers?.origin;
  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host;
  if (origin && host && (origin === `https://${host}` || origin === `http://${host}`)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req?.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const route = extractApiRoute(req);
  const method = String(req?.method || 'GET').toUpperCase();

  try {
    switch (route) {
      case 'health':
        if (method === 'GET') return await handleHealth(req, res);
        break;
      case 'db/status':
        if (method === 'GET') return await handleDbStatus(req, res);
        break;
      case 'db/version':
        if (method === 'GET') return await handleDbVersion(req, res);
        break;
      case 'db/init':
        if (method === 'GET') return await handleDbInit(req, res);
        break;
      case 'db/config':
        if (method === 'POST') return await handleDbConfig(req, res);
        break;
      case 'db/sync':
        if (method === 'POST') return await handleDbSync(req, res);
        break;
      case 'db/bootstrap':
        if (method === 'POST') return await handleDbBootstrap(req, res);
        break;
      case 'db/auto-provision':
        if (method === 'POST') return await handleDbAutoProvision(req, res);
        break;
      case 'auth/login':
        if (method === 'POST') return await handleAuthLogin(req, res);
        break;
      case 'auth/change-password':
        if (method === 'POST') return await handleAuthChangePassword(req, res);
        break;
      case 'auth/users':
        if (method === 'GET') return await handleAuthUsersGet(req, res);
        if (method === 'POST') return await handleAuthUsersUpsert(req, res);
        if (method === 'DELETE') return await handleAuthUsersDelete(req, res);
        break;
      case 'sync/spreadsheet':
        if (method === 'POST') return await handleSyncSpreadsheet(req, res);
        break;
      case 'webhook/auto-sync':
        if (method === 'POST') return await handleWebhookAutoSync(req, res);
        break;
      case 'webhook/script':
        if (method === 'GET') return await handleWebhookScript(req, res);
        break;
      case 'gemini/advisor':
        if (method === 'POST') return await handleGeminiAdvisor(req, res);
        break;
      case 'gemini/training-plan':
        if (method === 'POST') return await handleGeminiTrainingPlan(req, res);
        break;
      default:
        break;
    }

    return sendJson(res, 404, { error: 'Endpoint not found', route });
  } catch (err: any) {
    return sendJson(res, 500, {
      error: 'Internal Server Error',
      route,
      message: err?.message || String(err),
    });
  }
}
