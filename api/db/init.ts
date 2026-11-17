import { handleDbInit } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleDbInit(req, res);
}
