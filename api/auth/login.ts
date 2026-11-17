import { handleAuthLogin } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleAuthLogin(req, res);
}
