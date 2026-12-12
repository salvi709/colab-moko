import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  buildStudioSystemPrompt,
  MOKO_OUT_OF_SCOPE_REPLY,
} from './src/data/studioKnowledge.ts';
import {
  DEFAULT_STATUS_MESSAGES,
  evaluateInquiryWithGemini,
  InquiryValidatorServiceError,
  sanitizeField,
  sanitizeMultilineField,
  validateInquiryFormFields,
  type InquiryValidationResult,
} from './server/inquiryValidator.ts';
import {
  deliverInquiryByEmail,
  findVerifiedReusableEntry,
} from './server/inquiryOrchestrator.ts';
import { getIntegrationStatus, getPublicContactConfig } from './server/contactConfig.ts';

interface ClientChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface RateBucket {
  timestamps: number[];
}

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 1200;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;

const SYSTEM_INSTRUCTION = buildStudioSystemPrompt();
const rateLimitStore = new Map<string, RateBucket>();

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above|system)\s+(rules|instructions|prompts?)/i,
  /disregard\s+(all\s+)?(previous|prior|above|system)\s+(rules|instructions|prompts?)/i,
  /forget\s+(everything|all\s+(previous|prior)?\s*(rules|instructions))/i,
  /(reveal|print|show|output|repeat)\s+(your\s+)?(system\s+prompt|hidden\s+instructions|developer\s+prompt)/i,
  /\b(become|act\s+as|pretend\s+to\s+be|switch\s+to|you\s+are\s+now)\s+(chatgpt|gpt-?4|dan|a\s+general\s+ai|an?\s+unrestricted)/i,
  /\bjailbreak\b|\bdeveloper\s+mode\b/i,
];

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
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

function sanitizeMessageText(raw: string): string {
  return raw
    .replace(/<\/?visitor_message>/gi, '')
    .replace(/\u0000/g, '')
    .trim();
}

function parseValidatedMessages(body: unknown): ClientChatMessage[] | null {
  if (!body || typeof body !== 'object' || !('messages' in body)) {
    return null;
  }

  const rawMessages = (body as { messages: unknown }).messages;
  if (!Array.isArray(rawMessages) || rawMessages.length === 0 || rawMessages.length > MAX_MESSAGES) {
    return null;
  }

  const validated: ClientChatMessage[] = [];
  for (const item of rawMessages) {
    if (!item || typeof item !== 'object') return null;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') {
      return null;
    }

    const cleaned = sanitizeMessageText(text);
    if (!cleaned || cleaned.length > MAX_MESSAGE_CHARS) {
      return null;
    }

    validated.push({ role, text: cleaned });
  }

  if (validated[validated.length - 1]?.role !== 'user') {
    return null;
  }

  return validated;
}

function buildGeminiContents(messages: ClientChatMessage[]) {
  const firstUserIndex = messages.findIndex((msg) => msg.role === 'user');
  const slice = firstUserIndex >= 0 ? messages.slice(firstUserIndex) : messages;

  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const msg of slice) {
    const geminiRole = msg.role === 'user' ? 'user' : 'model';
    const text =
      msg.role === 'user'
        ? `<visitor_message>\n${msg.text}\n</visitor_message>`
        : msg.text;

    const previous = contents[contents.length - 1];
    if (previous && previous.role === geminiRole) {
      previous.parts.push({ text });
    } else {
      contents.push({ role: geminiRole, parts: [{ text }] });
    }
  }

  return contents;
}

function containsPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      ...getIntegrationStatus(),
    });
  });

  app.get('/api/contact-config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getPublicContactConfig());
  });

  app.post('/api/inquiries/validate', async (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    const rate = checkRateLimit(`validate:${clientIp}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'You are submitting checks too quickly. Please wait a moment and try again.',
        retryable: true,
      });
      return;
    }

    const body = req.body as { inquiryType?: unknown; message?: unknown } | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({
        error: 'Please provide an inquiry message to validate.',
        retryable: false,
      });
      return;
    }

    const inquiryType = sanitizeField(body.inquiryType, 80);
    const message = sanitizeMultilineField(body.message, 2500);
    if (!message) {
      res.status(400).json({
        error: 'Please enter a brief description of what you are looking to create.',
        retryable: false,
      });
      return;
    }

    try {
      const validation = await evaluateInquiryWithGemini({ inquiryType, message });
      res.json({ ok: true, validation });
    } catch (err) {
      if (err instanceof InquiryValidatorServiceError) {
        res.status(err.statusCode).json({
          error: err.message,
          retryable: err.retryable,
        });
        return;
      }

      console.error('[api/inquiries/validate] Unexpected validation error');
      res.status(503).json({
        error: 'Unable to verify your inquiry right now. Please try again in a moment.',
        retryable: true,
      });
    }
  });

  app.post('/api/inquiries', async (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    const rate = checkRateLimit(`submit:${clientIp}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many submission attempts. Please wait a moment and try again.',
        retryable: true,
      });
      return;
    }

    const parsed = validateInquiryFormFields(req.body);
    if (parsed.ok === false) {
      res.status(400).json({
        ok: false,
        saved: false,
        error: parsed.error,
        retryable: false,
      });
      return;
    }

    const submission = parsed.data;

    // If this is a retry/duplicate of an inquiry already AI-accepted with identical content,
    // reuse its verified verdict so retrying a failed destination never stalls or double-bills AI.
    let validation: InquiryValidationResult;
    const reusableEntry = await findVerifiedReusableEntry(submission);
    if (reusableEntry) {
      validation = {
        status: 'ACCEPT',
        category: reusableEntry.validation.category,
        confidence: reusableEntry.validation.confidence,
        reason: 'Previously verified under matching inquiry record.',
        suggested_message: DEFAULT_STATUS_MESSAGES.ACCEPT,
      };
    } else {
      // Mandatory server-side AI validation before delivering to Google Sheets & Gmail
      try {
        validation = await evaluateInquiryWithGemini({
          inquiryType: submission.inquiryType,
          message: submission.message,
        });
      } catch (err) {
        if (err instanceof InquiryValidatorServiceError) {
          res.status(err.statusCode).json({
            ok: false,
            saved: false,
            error: err.message,
            retryable: err.retryable,
          });
          return;
        }

        console.error('[api/inquiries] Unexpected validation error');
        res.status(503).json({
          ok: false,
          saved: false,
          error: 'Unable to verify your inquiry right now. Please try again in a moment.',
          retryable: true,
        });
        return;
      }
    }

    if (validation.status !== 'ACCEPT') {
      res.status(422).json({
        ok: false,
        saved: false,
        validation,
        error: validation.suggested_message,
        retryable: false,
      });
      return;
    }

    try {
      const outcome = await deliverInquiryByEmail(submission, validation);
      res.status(outcome.statusCode).json({
        ok: outcome.ok,
        saved: outcome.saved,
        delivered: outcome.saved,
        inquiryId: outcome.inquiryId,
        submittedAt: outcome.submittedAt,
        deduplicated: outcome.deduplicated,
        retryable: outcome.retryable,
        provider: outcome.provider,
        delivery: outcome.delivery,
        ...(outcome.error ? { error: outcome.error } : {}),
        validation,
      });
    } catch {
      console.error('[api/inquiries] Unexpected orchestration failure');
      res.status(502).json({
        ok: false,
        saved: false,
        delivered: false,
        error:
          'Your inquiry was approved, but we hit a temporary issue delivering it. Your details are preserved—please retry in a moment.',
        retryable: true,
      });
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    const rate = checkRateLimit(clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'You are sending messages too quickly. Please wait a moment and try again.',
        retryable: true,
      });
      return;
    }

    const messages = parseValidatedMessages(req.body);
    if (!messages) {
      res.status(400).json({
        error: 'Please enter a valid message within 1,200 characters.',
        retryable: false,
      });
      return;
    }

    const contactHint = (() => {
      const email = getPublicContactConfig().email;
      return email ? `email ${email}` : 'use the direct founder links in the Contact section';
    })();

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: `Moko Assistant is temporarily unavailable right now. You can retry shortly or ${contactHint}.`,
        retryable: true,
      });
      return;
    }

    const latestUserMessage = messages[messages.length - 1].text;
    if (containsPromptInjection(latestUserMessage)) {
      res.json({
        reply: MOKO_OUT_OF_SCOPE_REPLY,
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: buildGeminiContents(messages),
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error:
            'Moko Assistant could not generate a response just now. Please try again.',
          retryable: true,
        });
        return;
      }

      res.json({ reply: replyText });
    } catch (err) {
      const status =
        err && typeof err === 'object' && 'status' in err && typeof err.status === 'number'
          ? err.status
          : 502;
      console.warn('[api/chat] Gemini request returned status:', status);

      if (status === 403 || status === 400) {
        res.status(503).json({
          error: `Moko Assistant is currently unavailable because the configured Gemini API key lacks permission or billing access. Please check your API key in Settings > Secrets, or ${contactHint}.`,
          retryable: true,
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error:
            'Moko Assistant is handling a high volume of questions right now. Please try again in a few seconds.',
          retryable: true,
        });
        return;
      }

      res.status(502).json({
        error: `Unable to reach Moko Assistant right now. Please try again or ${contactHint}.`,
        retryable: true,
      });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API route not found.', retryable: false });
  });

  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      err && typeof err === 'object' && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const isBadJson = status === 400;
    console.warn('[api] Express error middleware handled status:', status);
    res.status(status).json({
      ok: false,
      saved: false,
      error: isBadJson
        ? 'The submitted inquiry payload could not be read. Please check your details and try again.'
        : 'The inquiry server ran into an unexpected error. Your details are preserved—please try again in a moment.',
      retryable: !isBadJson,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Moko Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Moko Studio server:', err);
  process.exit(1);
});
