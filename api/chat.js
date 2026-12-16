"use strict";
import { handleChatRequest } from '../server/httpHandlers.ts';
export default async function handler(req, res) {
    await handleChatRequest(req, res);
}
