import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  InquiryValidationResult,
  ValidatedInquirySubmission,
} from './inquiryValidator.ts';

export interface SaveInquiryOutcome {
  saved: true;
  destination: 'google_sheets' | 'local_validated_store';
  sheetsConfigured: boolean;
  submittedAt: string;
}

const SHEETS_TIMEOUT_MS = 10_000;
const LOCAL_STORE_DIR = path.resolve(process.cwd(), 'storage');
const LOCAL_STORE_FILE = path.join(LOCAL_STORE_DIR, 'validated-inquiries.jsonl');

function isDisallowedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  // Block private IPv4 ranges and link-local metadata IP
  if (/^10\./.test(lower)) return true;
  if (/^127\./.test(lower)) return true;
  if (/^169\.254\./.test(lower)) return true;
  if (/^192\.168\./.test(lower)) return true;
  const match172 = /^172\.(\d{1,3})\./.exec(lower);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }

  return false;
}

function parseSafeSheetsWebhookUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Configured Google Sheets webhook URL is invalid.');
  }

  if (parsed.protocol !== 'https:' || isDisallowedHost(parsed.hostname)) {
    throw new Error('Configured Google Sheets webhook URL is not permitted.');
  }

  return parsed;
}

async function appendToGoogleSheetsWebhook(
  webhookUrl: URL,
  payload: Record<string, unknown>
): Promise<void> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SHEETS_TIMEOUT_MS);

  try {
    const response = await fetch(webhookUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Google Sheets webhook responded with status ${response.status}.`);
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = (await response.json().catch(() => null)) as
        | { ok?: boolean; result?: string; error?: string }
        | null;
      if (json && (json.ok === false || json.result === 'error')) {
        throw new Error(json.error || 'Google Sheets webhook rejected the submission.');
      }
    }
  } finally {
    clearTimeout(timer);
  }
}

async function appendToLocalValidatedStore(payload: Record<string, unknown>): Promise<void> {
  await fs.mkdir(LOCAL_STORE_DIR, { recursive: true });
  await fs.appendFile(LOCAL_STORE_FILE, JSON.stringify(payload) + '\n', 'utf8');
}

export async function saveValidatedInquiry(
  submission: ValidatedInquirySubmission,
  validation: InquiryValidationResult
): Promise<SaveInquiryOutcome> {
  if (validation.status !== 'ACCEPT') {
    throw new Error('Refused to store an inquiry that has not been classified as ACCEPT.');
  }

  const submittedAt = new Date().toISOString();

  // Preserve standard inquiry schema fields cleanly for Google Sheets append
  const sheetPayload = {
    submittedAt,
    fullName: submission.fullName,
    email: submission.email,
    phone: submission.phone,
    inquiryType: submission.inquiryType || validation.category,
    message: submission.message,
    aiStatus: validation.status,
    aiCategory: validation.category,
    aiConfidence: validation.confidence,
  };

  const configuredWebhook = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  if (configuredWebhook) {
    const safeUrl = parseSafeSheetsWebhookUrl(configuredWebhook);
    await appendToGoogleSheetsWebhook(safeUrl, sheetPayload);
    return {
      saved: true,
      destination: 'google_sheets',
      sheetsConfigured: true,
      submittedAt,
    };
  }

  await appendToLocalValidatedStore(sheetPayload);
  return {
    saved: true,
    destination: 'local_validated_store',
    sheetsConfigured: false,
    submittedAt,
  };
}
