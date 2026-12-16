import type { NodeHttpRequest, NodeHttpResponse } from '../server/httpHandlers.ts';
import { handleContactConfigRequest } from '../server/httpHandlers.ts';

export default async function handler(req: NodeHttpRequest, res: NodeHttpResponse) {
  await handleContactConfigRequest(req, res);
}
