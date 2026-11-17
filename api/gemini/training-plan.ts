import { handleGeminiTrainingPlan } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleGeminiTrainingPlan(req, res);
}
