import type { NodeHttpRequest, NodeHttpResponse } from '../server/httpHandlers.ts';
import { handleHealthRequest } from '../server/httpHandlers.ts';

export default async function handler(req: NodeHttpRequest, res: NodeHttpResponse) {
  await handleHealthRequest(req, res);
}
