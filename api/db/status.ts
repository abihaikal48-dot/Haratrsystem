import { handleDbStatus } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleDbStatus(req, res);
}
