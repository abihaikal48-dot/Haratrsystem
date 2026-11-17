import { handleSyncSpreadsheet } from '../_lib/backend';
export default async function handler(req: any, res: any) {
  return handleSyncSpreadsheet(req, res);
}
