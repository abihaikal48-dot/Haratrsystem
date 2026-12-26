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
  handleAuthMe,
  handleAuthLogout,
  handleAuthChangePassword,
  handleAuthUsersGet,
  handleAuthUsersUpsert,
  handleAuthUsersDelete,
  handleSyncSpreadsheet,
  handleWebhookAutoSync,
  handleWebhookScript,
  handleAuditEventPost,
  handleAuditLogsGet,
  handleAuthReauth,
  handleExamSessionCreate,
  handleExamSessionList,
  handleExamSessionRevoke,
  handleExamVerifyPin,
  handleExamSubmit,
  sendJson,
} from './backend.ts';
import { isCookieMutationOriginValid, sendSecurityError } from './security.ts';

export function applyCorsHeaders(req: any, res: any): boolean {
  const origin = req?.headers?.origin;
  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host;
  if (origin && host && (origin === `https://${host}` || origin === `http://${host}`)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

  if (req?.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

export function extractNormalizedApiRoute(req: any): string {
  if (req?.query?.__route) {
    const raw = Array.isArray(req.query.__route)
      ? req.query.__route.join('/')
      : String(req.query.__route);
    return raw.replace(/^\/+|\/+$/g, '');
  }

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

/**
 * Single authoritative API dispatcher shared by Express (server.ts) and Vercel Serverless (api/index.ts).
 */
export async function dispatchApiRequest(req: any, res: any): Promise<void> {
  if (applyCorsHeaders(req, res)) return;

  const route = extractNormalizedApiRoute(req);
  const method = String(req?.method || 'GET').toUpperCase();

  if (!isCookieMutationOriginValid(req)) {
    return sendSecurityError(res, 403, 'Permintaan lintas domain tidak diizinkan.');
  }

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
      case 'auth/me':
        if (method === 'GET') return await handleAuthMe(req, res);
        break;
      case 'auth/logout':
        if (method === 'POST') return await handleAuthLogout(req, res);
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
      case 'audit/event':
        if (method === 'POST') return await handleAuditEventPost(req, res);
        break;
      case 'audit/logs':
        if (method === 'GET') return await handleAuditLogsGet(req, res);
        break;
      case 'auth/reauth':
        if (method === 'POST') return await handleAuthReauth(req, res);
        break;
      case 'exam/session':
        if (method === 'GET') return await handleExamSessionList(req, res);
        if (method === 'POST') return await handleExamSessionCreate(req, res);
        if (method === 'DELETE') return await handleExamSessionRevoke(req, res);
        break;
      case 'exam/verify-pin':
        if (method === 'POST') return await handleExamVerifyPin(req, res);
        break;
      case 'exam/submit':
        if (method === 'POST') return await handleExamSubmit(req, res);
        break;
      default:
        break;
    }

    sendJson(res, 404, { error: 'Endpoint not found', route });
  } catch (err: any) {
    sendJson(res, 500, {
      error: 'Internal Server Error',
      route,
      message: err?.message || String(err),
    });
  }
}
