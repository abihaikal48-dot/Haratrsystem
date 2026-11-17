import { handleHealth } from './_lib/backend';
export default async function handler(req: any, res: any) {
  return handleHealth(req, res);
}
