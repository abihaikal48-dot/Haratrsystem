import { handleAuthChangePassword } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleAuthChangePassword(req, res);
}
