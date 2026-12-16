import type { NodeHttpRequest, NodeHttpResponse } from '../../server/httpHandlers.ts';
import { handleInquiryValidateRequest } from '../../server/httpHandlers.ts';

export default async function handler(req: NodeHttpRequest, res: NodeHttpResponse) {
  await handleInquiryValidateRequest(req, res);
}
