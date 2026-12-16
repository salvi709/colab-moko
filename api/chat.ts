import type { NodeHttpRequest, NodeHttpResponse } from '../server/httpHandlers.ts';
import { handleChatRequest } from '../server/httpHandlers.ts';

export default async function handler(req: NodeHttpRequest, res: NodeHttpResponse) {
  await handleChatRequest(req, res);
}
