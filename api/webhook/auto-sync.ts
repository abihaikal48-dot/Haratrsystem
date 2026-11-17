import { handleWebhookAutoSync } from '../_lib/backend';

export default async function handler(req: any, res: any) {
  return handleWebhookAutoSync(req, res);
}
