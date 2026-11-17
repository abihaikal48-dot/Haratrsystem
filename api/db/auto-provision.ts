import { handleDbAutoProvision } from '../_lib/backend';

export default async function handler(req: any, res: any) {
  return handleDbAutoProvision(req, res);
}
