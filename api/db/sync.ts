import { handleDbSync } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleDbSync(req, res);
}
