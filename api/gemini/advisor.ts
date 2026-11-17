import { handleGeminiAdvisor } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleGeminiAdvisor(req, res);
}
