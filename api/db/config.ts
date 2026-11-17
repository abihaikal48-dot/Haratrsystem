import { handleDbConfig } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleDbConfig(req, res);
}
