import type { NodeHttpRequest, NodeHttpResponse } from '../../server/httpHandlers.ts';
import { handleInquirySubmitRequest } from '../../server/httpHandlers.ts';

export default async function handler(req: NodeHttpRequest, res: NodeHttpResponse) {
  await handleInquirySubmitRequest(req, res);
}
