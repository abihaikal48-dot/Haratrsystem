import { handleWebhookScript } from '../_lib/backend';

export default async function handler(req: any, res: any) {
  return handleWebhookScript(req, res);
}
