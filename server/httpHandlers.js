"use strict";
import { getIntegrationStatus, getPublicContactConfig } from './contactConfig.ts';
import { probeGoogleSheetsHealth } from './googleSheetsService.ts';
import { findVerifiedReusableEntry, orchestrateInquirySubmission, } from './inquiryOrchestrator.ts';
import { DEFAULT_STATUS_MESSAGES, enhanceInquiryWithGemini, InquiryValidatorServiceError, normalizeAllowedService, runSubmissionSafetyGuards, sanitizeField, sanitizeMultilineField, validateInquiryFormFields, } from './inquiryValidator.ts';
import { handleMokoChat, MokoChatServiceError, parseValidatedChatMessages, } from './mokoChatService.ts';
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const MAX_JSON_BODY_BYTES = 32 * 1024;
const rateLimitStore = new Map();
function sendJson(res, statusCode, payload, extraHeaders) {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    if (extraHeaders) {
        for (const [key, value] of Object.entries(extraHeaders)) {
            res.setHeader(key, value);
        }
    }
    res.end(JSON.stringify(payload));
}
function enforceMethod(req, res, allowedMethod) {
    const method = (req.method ?? 'GET').toUpperCase();
    if (method === allowedMethod)
        return true;
    sendJson(res, 405, { ok: false, error: `Method ${method} not allowed.`, retryable: false }, { Allow: allowedMethod });
    return false;
}
export function getClientIp(req) {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
        return forwarded.split(',')[0].trim();
    }
    if (Array.isArray(forwarded) && forwarded[0]) {
        return forwarded[0].split(',')[0].trim();
    }
    const realIp = req.headers['x-real-ip'];
    if (typeof realIp === 'string' && realIp.trim()) {
        return realIp.trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
}
export function checkRateLimit(clientKey) {
    const now = Date.now();
    const bucket = rateLimitStore.get(clientKey) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
    if (bucket.timestamps.length >= RATE_MAX_REQUESTS) {
        const oldest = bucket.timestamps[0] ?? now;
        const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
        rateLimitStore.set(clientKey, bucket);
        return { allowed: false, retryAfterSec };
    }
    bucket.timestamps.push(now);
    rateLimitStore.set(clientKey, bucket);
    if (rateLimitStore.size > 1000) {
        for (const [key, entry] of rateLimitStore.entries()) {
            if (entry.timestamps.every((ts) => now - ts >= RATE_WINDOW_MS)) {
                rateLimitStore.delete(key);
            }
        }
    }
    return { allowed: true, retryAfterSec: 0 };
}
async function readJsonBody(req) {
    if (req.body !== undefined) {
        if (typeof req.body === 'string') {
            if (!req.body.trim())
                return { ok: true, body: {} };
            try {
                return { ok: true, body: JSON.parse(req.body) };
            }
            catch {
                return { ok: false, statusCode: 400, error: 'Invalid JSON request body.' };
            }
        }
        if (Buffer.isBuffer(req.body)) {
            const text = req.body.toString('utf8').trim();
            if (!text)
                return { ok: true, body: {} };
            try {
                return { ok: true, body: JSON.parse(text) };
            }
            catch {
                return { ok: false, statusCode: 400, error: 'Invalid JSON request body.' };
            }
        }
        return { ok: true, body: req.body };
    }
    return new Promise((resolve) => {
        const chunks = [];
        let totalBytes = 0;
        let settled = false;
        const finish = (result) => {
            if (!settled) {
                settled = true;
                resolve(result);
            }
        };
        req.on('data', (chunk) => {
            if (settled)
                return;
            const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
            totalBytes += buf.length;
            if (totalBytes > MAX_JSON_BODY_BYTES) {
                finish({ ok: false, statusCode: 413, error: 'Request payload is too large.' });
                req.destroy();
                return;
            }
            chunks.push(buf);
        });
        req.on('end', () => {
            if (settled)
                return;
            const raw = Buffer.concat(chunks).toString('utf8').trim();
            if (!raw) {
                finish({ ok: true, body: {} });
                return;
            }
            try {
                finish({ ok: true, body: JSON.parse(raw) });
            }
            catch {
                finish({ ok: false, statusCode: 400, error: 'Invalid JSON request body.' });
            }
        });
        req.on('error', () => {
            finish({ ok: false, statusCode: 400, error: 'Unable to read request body.' });
        });
    });
}
export async function handleHealthRequest(req, res) {
    if (!enforceMethod(req, res, 'GET'))
        return;
    const shouldProbeSheets = Boolean(req.url && /[?&]probe=sheets(?:&|$)/.test(req.url));
    const sheetsHealth = shouldProbeSheets ? await probeGoogleSheetsHealth() : undefined;
    sendJson(res, 200, {
        ok: true,
        ...getIntegrationStatus(),
        ...(sheetsHealth ? { sheetsHealth } : {}),
    });
}
export async function handleContactConfigRequest(req, res) {
    if (!enforceMethod(req, res, 'GET'))
        return;
    sendJson(res, 200, { ...getPublicContactConfig() });
}
export async function handleChatRequest(req, res) {
    const requestStartMs = Date.now();
    const requestId = `req-${requestStartMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    try {
        if (!enforceMethod(req, res, 'POST'))
            return;
        console.info(`[api/chat][${requestId}] Incoming request received`);
        const clientIp = getClientIp(req);
        const rate = checkRateLimit(`chat:${clientIp}`);
        if (!rate.allowed) {
            const totalDurationMs = Date.now() - requestStartMs;
            console.warn(`[api/chat][${requestId}] Rate limit blocked status=429 totalDurationMs=${totalDurationMs}`);
            sendJson(res, 429, {
                success: false,
                ok: false,
                error: 'You are sending messages too quickly. Please wait a moment and try again.',
                retryable: true,
            }, { 'Retry-After': String(rate.retryAfterSec) });
            return;
        }
        const parsedBody = await readJsonBody(req);
        if (parsedBody.ok === false) {
            const totalDurationMs = Date.now() - requestStartMs;
            console.warn(`[api/chat][${requestId}] Body validation failed status=${parsedBody.statusCode} totalDurationMs=${totalDurationMs}`);
            sendJson(res, parsedBody.statusCode, {
                success: false,
                ok: false,
                error: parsedBody.error,
                retryable: false,
            });
            return;
        }
        const messages = parseValidatedChatMessages(parsedBody.body);
        if (!messages) {
            const totalDurationMs = Date.now() - requestStartMs;
            console.warn(`[api/chat][${requestId}] Message validation failed status=400 totalDurationMs=${totalDurationMs}`);
            sendJson(res, 400, {
                success: false,
                ok: false,
                error: 'Please enter a valid message within 1,200 characters.',
                retryable: false,
            });
            return;
        }
        console.info(`[api/chat][${requestId}] Request validation completed msgCount=${messages.length} elapsedMs=${Date.now() - requestStartMs}`);
        const result = await handleMokoChat(messages, { requestId, requestStartMs });
        const totalDurationMs = Date.now() - requestStartMs;
        console.info(`[api/chat][${requestId}] Backend response sent status=200 success=true model=${result.model} decision=${result.decision} totalDurationMs=${totalDurationMs}`);
        sendJson(res, 200, {
            success: true,
            ok: true,
            reply: result.reply,
            decision: result.decision,
            category: result.category,
            model: result.model,
            ...(result.generationId ? { generationId: result.generationId } : {}),
            ...(result.mixed ? { mixed: true } : {}),
        });
    }
    catch (err) {
        const totalDurationMs = Date.now() - requestStartMs;
        if (err instanceof MokoChatServiceError) {
            const logFn = err.statusCode === 429 ? console.info : console.warn;
            logFn(`[api/chat][${requestId}] Backend response sent status=${err.statusCode} success=false totalDurationMs=${totalDurationMs} ${err.diagnostic ?? ''}`);
            const extraHeaders = err.retryAfterSec
                ? { 'Retry-After': String(err.retryAfterSec) }
                : undefined;
            sendJson(res, err.statusCode, {
                success: false,
                ok: false,
                error: err.message,
                retryable: err.retryable,
                ...(err.quotaExhausted ? { quotaExhausted: true } : {}),
                ...(err.diagnostic ? { diagnostic: err.diagnostic } : {}),
            }, extraHeaders);
            return;
        }
        const errName = err instanceof Error ? err.name : 'UnknownError';
        console.error(`[api/chat][${requestId}] Unexpected chat failure type=${errName} totalDurationMs=${totalDurationMs}`);
        sendJson(res, 502, {
            success: false,
            ok: false,
            error: 'Unable to reach Moko AI right now. Please try again in a moment or use the Inquiry section below.',
            retryable: true,
        });
    }
}
export async function handleInquiryValidateRequest(req, res) {
    if (!enforceMethod(req, res, 'POST'))
        return;
    const clientIp = getClientIp(req);
    const rate = checkRateLimit(`validate:${clientIp}`);
    if (!rate.allowed) {
        sendJson(res, 429, {
            ok: false,
            error: 'You are submitting checks too quickly. Please wait a moment and try again.',
            retryable: true,
        }, { 'Retry-After': String(rate.retryAfterSec) });
        return;
    }
    const parsedBody = await readJsonBody(req);
    if (parsedBody.ok === false) {
        sendJson(res, parsedBody.statusCode, {
            ok: false,
            error: parsedBody.error,
            retryable: false,
        });
        return;
    }
    const body = parsedBody.body;
    if (!body || typeof body !== 'object') {
        sendJson(res, 400, {
            ok: false,
            error: 'Please provide an inquiry message to validate.',
            retryable: false,
        });
        return;
    }
    const rawType = Array.isArray(body.selectedServices)
        ? body.selectedServices.map((s) => sanitizeField(s, 80)).filter(Boolean).join(', ')
        : Array.isArray(body.inquiryType)
            ? body.inquiryType.map((s) => sanitizeField(s, 80)).filter(Boolean).join(', ')
            : sanitizeField(body.inquiryType, 240);
    const inquiryType = normalizeAllowedService(rawType) || rawType;
    const message = sanitizeMultilineField(body.message, 2500);
    if (!message && !inquiryType) {
        sendJson(res, 400, {
            ok: false,
            error: 'Please select at least one service or enter a brief project description.',
            retryable: false,
        });
        return;
    }
    try {
        const enhancement = await enhanceInquiryWithGemini({ inquiryType, message });
        sendJson(res, 200, { ok: true, enhancement });
    }
    catch (err) {
        if (err instanceof InquiryValidatorServiceError) {
            const extraHeaders = err.retryAfterSec
                ? { 'Retry-After': String(err.retryAfterSec) }
                : undefined;
            sendJson(res, err.statusCode, {
                ok: false,
                error: err.message,
                retryable: err.retryable,
                ...(err.quotaExhausted ? { quotaExhausted: true } : {}),
                ...(err.aiUnavailable ? { aiUnavailable: true } : {}),
            }, extraHeaders);
            return;
        }
        console.error('[api/inquiries/validate] Unexpected enhancement error');
        sendJson(res, 503, {
            ok: false,
            error: 'AI writing assistance is temporarily unavailable right now—your description is preserved and ready to send.',
            retryable: true,
        });
    }
}
export async function handleInquirySubmitRequest(req, res) {
    if (!enforceMethod(req, res, 'POST'))
        return;
    const clientIp = getClientIp(req);
    const rate = checkRateLimit(`submit:${clientIp}`);
    if (!rate.allowed) {
        sendJson(res, 429, {
            ok: false,
            saved: false,
            delivered: false,
            error: 'Too many submission attempts. Please wait a moment and try again.',
            retryable: true,
        }, { 'Retry-After': String(rate.retryAfterSec) });
        return;
    }
    const parsedBody = await readJsonBody(req);
    if (parsedBody.ok === false) {
        sendJson(res, parsedBody.statusCode, {
            ok: false,
            saved: false,
            delivered: false,
            error: parsedBody.error,
            retryable: false,
        });
        return;
    }
    const parsed = validateInquiryFormFields(parsedBody.body);
    if (parsed.ok === false) {
        sendJson(res, 400, {
            ok: false,
            saved: false,
            delivered: false,
            error: parsed.error,
            retryable: false,
        });
        return;
    }
    const submission = parsed.data;
    let validation;
    const reusableEntry = await findVerifiedReusableEntry(submission);
    if (reusableEntry) {
        validation = {
            status: 'ACCEPT',
            category: reusableEntry.validation.category,
            confidence: reusableEntry.validation.confidence,
            reason: 'Previously verified under matching inquiry record.',
            suggested_message: DEFAULT_STATUS_MESSAGES.ACCEPT,
        };
    }
    else {
        const safetyBlock = runSubmissionSafetyGuards(submission.message);
        if (safetyBlock) {
            validation = safetyBlock;
        }
        else {
            validation = {
                status: 'ACCEPT',
                category: submission.inquiryType || 'Studio Inquiry',
                confidence: 0.95,
                reason: 'Inquiry passed submission safety checks.',
                suggested_message: DEFAULT_STATUS_MESSAGES.ACCEPT,
            };
        }
    }
    if (validation.status !== 'ACCEPT') {
        sendJson(res, 422, {
            ok: false,
            saved: false,
            delivered: false,
            validation,
            error: validation.suggested_message,
            retryable: false,
        });
        return;
    }
    try {
        const outcome = await orchestrateInquirySubmission(submission, validation);
        sendJson(res, outcome.statusCode, {
            ok: outcome.ok,
            saved: outcome.saved,
            delivered: outcome.delivered,
            partialSuccess: outcome.partialSuccess,
            inquiryId: outcome.inquiryId,
            submittedAt: outcome.submittedAt,
            deduplicated: outcome.deduplicated,
            retryable: outcome.retryable,
            provider: outcome.provider,
            delivery: outcome.delivery,
            ...(outcome.error ? { error: outcome.error } : {}),
            validation,
        });
    }
    catch {
        console.error('[api/inquiries] Unexpected orchestration failure');
        sendJson(res, 502, {
            ok: false,
            saved: false,
            delivered: false,
            partialSuccess: false,
            error: 'Your inquiry was approved, but we hit a temporary issue delivering it. Your details are preserved—please retry in a moment.',
            retryable: true,
        });
    }
}
