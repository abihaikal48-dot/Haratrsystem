import { handleDbBootstrap } from '../_lib/backend';

export default async function handler(req: any, res: any) {
  return handleDbBootstrap(req, res);
}
