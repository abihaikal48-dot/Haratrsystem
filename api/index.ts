import { dispatchApiRequest } from './_lib/router.js';

export default async function handler(req: any, res: any) {
  return dispatchApiRequest(req, res);
}
