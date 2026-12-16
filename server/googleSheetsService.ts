import {
  getGoogleSheetsDeliveryConfig,
  type GoogleSheetsDeliveryConfig,
} from './contactConfig.ts';
import type { InquiryDeliveryRecord } from './emailService.ts';

export type GoogleSheetsErrorCode =
  | 'NOT_CONFIGURED'
  | 'INVALID_CONFIG'
  | 'AUTH_FAILED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'UPSTREAM_ERROR';

export class GoogleSheetsDeliveryError extends Error {
  readonly code: GoogleSheetsErrorCode;
  readonly retryable: boolean;
  readonly statusCode: number;

  constructor(
    code: GoogleSheetsErrorCode,
    message: string,
    options?: { retryable?: boolean; statusCode?: number }
  ) {
    super(message);
    this.name = 'GoogleSheetsDeliveryError';
    this.code = code;
    this.retryable = options?.retryable ?? false;
    this.statusCode = options?.statusCode ?? 502;
  }
}

export interface GoogleSheetsDeliveryResult {
  provider: 'google-apps-script';
  rowNumber?: number;
  deduplicated: boolean;
  externalRef: string;
}

export interface SendInquiryToSheetsOptions {
  fetchFn?: typeof fetch;
  configOverride?: GoogleSheetsDeliveryConfig;
}

const SHEETS_TIMEOUT_MS = 12_000;
const SUBMISSION_ID_PATTERN = /^[a-zA-Z0-9_-]{8,80}$/;

export function isValidAppsScriptExecUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const isAllowedHost =
      host === 'script.google.com' || host === 'script.googleusercontent.com';
    if (!isAllowedHost) return false;
    return parsed.pathname.endsWith('/exec');
  } catch {
    return false;
  }
}

export function buildAppsScriptRowPayload(
  record: InquiryDeliveryRecord,
  secret?: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    submissionId: record.inquiryId,
    inquiryId: record.inquiryId,
    submittedAt: record.submittedAt,
    fullName: record.fullName,
    email: record.email,
    phone: record.phone,
    services: record.inquiryType,
    selectedServices: record.inquiryType,
    inquiryType: record.inquiryType,
    projectDescription: record.message,
    message: record.message,
    budget: record.budget,
    additionalDetails: record.timeline,
    timeline: record.timeline,
    submissionStatus: record.inquiryStatus,
    inquiryStatus: record.inquiryStatus,
  };

  if (secret) {
    payload.secret = secret;
  }

  return payload;
}

export async function sendInquiryToGoogleSheets(
  record: InquiryDeliveryRecord,
  options?: SendInquiryToSheetsOptions
): Promise<GoogleSheetsDeliveryResult> {
  if (record.aiStatus !== 'ACCEPT') {
    throw new GoogleSheetsDeliveryError(
      'INVALID_CONFIG',
      'Refused to store an inquiry that has not been classified as ACCEPT.',
      { retryable: false, statusCode: 422 }
    );
  }

  if (!SUBMISSION_ID_PATTERN.test(record.inquiryId)) {
    throw new GoogleSheetsDeliveryError(
      'INVALID_CONFIG',
      'Inquiry submissionId is missing or invalid.',
      { retryable: false, statusCode: 400 }
    );
  }

  const config = options?.configOverride ?? getGoogleSheetsDeliveryConfig();
  if (config.configured === false) {
    throw new GoogleSheetsDeliveryError('NOT_CONFIGURED', config.missingReason, {
      retryable: false,
      statusCode: 503,
    });
  }

  if (!isValidAppsScriptExecUrl(config.scriptUrl)) {
    throw new GoogleSheetsDeliveryError(
      'INVALID_CONFIG',
      'GOOGLE_APPS_SCRIPT_URL must be an HTTPS script.google.com Web App URL ending in /exec.',
      { retryable: false, statusCode: 503 }
    );
  }

  const fetchFn = options?.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SHEETS_TIMEOUT_MS);

  try {
    const response = await fetchFn(config.scriptUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(buildAppsScriptRowPayload(record, config.secret)),
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const rawText = await response.text();
    const looksLikeHtml =
      contentType.includes('text/html') || /^\s*(?:<!doctype|<html)\b/i.test(rawText);

    if (looksLikeHtml) {
      console.warn(
        '[googleSheetsService] Apps Script POST returned HTML instead of JSON (check Web App "Who has access: Anyone" and script authorization).'
      );
      throw new GoogleSheetsDeliveryError(
        'AUTH_FAILED',
        'Google Apps Script returned an HTML page instead of JSON. Ensure the Web App is deployed with access set to "Anyone" and script permissions are authorized.',
        { retryable: false, statusCode: 503 }
      );
    }

    let parsedJson: unknown = null;
    if (rawText) {
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        parsedJson = null;
      }
    }

    const payload =
      parsedJson && typeof parsedJson === 'object' && !Array.isArray(parsedJson)
        ? (parsedJson as {
            ok?: unknown;
            saved?: unknown;
            status?: unknown;
            code?: unknown;
            error?: unknown;
            deduplicated?: unknown;
            rowNumber?: unknown;
            inquiryId?: unknown;
            submissionId?: unknown;
          })
        : null;

    const code = typeof payload?.code === 'string' ? payload.code : '';
    const safeError =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error.trim().slice(0, 140)
        : '';

    if (
      response.status === 401 ||
      response.status === 403 ||
      code === 'UNAUTHORIZED' ||
      code === 'SERVER_MISCONFIGURED'
    ) {
      const authReason =
        code === 'SERVER_MISCONFIGURED'
          ? 'MOKO_WEBHOOK_SECRET is not set in Apps Script Script Properties.'
          : code === 'UNAUTHORIZED'
            ? config.secret
              ? 'GOOGLE_APPS_SCRIPT_SECRET does not match MOKO_WEBHOOK_SECRET in Apps Script Script Properties.'
              : 'GOOGLE_APPS_SCRIPT_SECRET is not set on the backend while MOKO_WEBHOOK_SECRET is required by Apps Script.'
            : `Apps Script returned HTTP ${response.status} (ensure Web App access is "Anyone").`;

      console.warn(
        `[googleSheetsService] auth_failed http=${response.status} appsScriptOk=${String(payload?.ok)} appsScriptCode=${code || 'none'} appsScriptError="${safeError}" reason="${authReason}"`
      );
      throw new GoogleSheetsDeliveryError(
        'AUTH_FAILED',
        `Google Apps Script authorization failed: ${authReason}`,
        { retryable: false, statusCode: 503 }
      );
    }

    if (response.status === 429) {
      console.warn(
        `[googleSheetsService] rate_limited http=429 appsScriptCode=${code || 'none'} appsScriptError="${safeError}"`
      );
      throw new GoogleSheetsDeliveryError(
        'RATE_LIMITED',
        'Google Apps Script quota or rate limit exceeded.',
        { retryable: true, statusCode: 502 }
      );
    }

    // Never treat HTTP 200 alone as proof of save: require parsed JSON with payload.ok === true
    if (!response.ok || !payload || payload.ok !== true || payload.saved === false) {
      const nonRetryableCodes = new Set([
        'VALIDATION_ERROR',
        'INVALID_SUBMISSION_ID',
        'MISSING_SUBMISSION_ID',
        'INVALID_JSON',
        'INVALID_REQUEST',
        'MISSING_SPREADSHEET_ID',
      ]);
      const retryable =
        !nonRetryableCodes.has(code) &&
        (response.status >= 500 ||
          code === 'LOCK_TIMEOUT' ||
          code === 'INTERNAL_ERROR' ||
          code === 'SPREADSHEET_UNREACHABLE' ||
          code === 'WORKSHEET_ERROR' ||
          !payload);
      const detail = safeError || `HTTP ${response.status}`;
      console.warn(
        `[googleSheetsService] save_failed http=${response.status} appsScriptOk=${String(payload?.ok)} appsScriptCode=${code || 'none'} appsScriptError="${safeError}" retryable=${retryable}`
      );
      throw new GoogleSheetsDeliveryError(
        nonRetryableCodes.has(code) ? 'INVALID_CONFIG' : 'UPSTREAM_ERROR',
        `Google Sheets storage failed (${detail}).`,
        {
          retryable,
          statusCode: retryable ? 502 : 503,
        }
      );
    }

    const rowNumber =
      typeof payload.rowNumber === 'number' &&
      Number.isInteger(payload.rowNumber) &&
      payload.rowNumber >= 2
        ? payload.rowNumber
        : undefined;
    const deduplicated = payload.deduplicated === true;
    const returnedId =
      typeof payload.submissionId === 'string' && payload.submissionId.trim()
        ? payload.submissionId.trim()
        : typeof payload.inquiryId === 'string' && payload.inquiryId.trim()
          ? payload.inquiryId.trim()
          : '';

    if (returnedId && returnedId !== record.inquiryId) {
      throw new GoogleSheetsDeliveryError(
        'UPSTREAM_ERROR',
        'Google Apps Script returned a mismatched submissionId.',
        { retryable: true, statusCode: 502 }
      );
    }

    const resolvedId = returnedId || record.inquiryId;

    return {
      provider: 'google-apps-script',
      rowNumber,
      deduplicated,
      externalRef: rowNumber ? `${resolvedId}#row-${rowNumber}` : resolvedId,
    };
  } catch (err) {
    if (err instanceof GoogleSheetsDeliveryError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new GoogleSheetsDeliveryError(
        'TIMEOUT',
        'Google Sheets storage request timed out.',
        { retryable: true, statusCode: 504 }
      );
    }
    throw new GoogleSheetsDeliveryError(
      'UPSTREAM_ERROR',
      'Unable to reach Google Apps Script Web App.',
      { retryable: true, statusCode: 502 }
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function probeGoogleSheetsHealth(
  options?: SendInquiryToSheetsOptions
): Promise<{
  ok: boolean;
  httpStatus?: number;
  status?: string;
  code?: string;
  htmlResponse?: boolean;
  latestScriptVersionDetected?: boolean;
  checks?: Record<string, unknown>;
  error?: string;
  postAuthProbe?: {
    httpStatus?: number;
    ok?: unknown;
    code?: string;
    error?: string;
    secretMatched?: boolean;
    htmlResponse?: boolean;
  };
}> {
  const config = options?.configOverride ?? getGoogleSheetsDeliveryConfig();
  if (config.configured === false) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      error: config.missingReason,
    };
  }

  if (!isValidAppsScriptExecUrl(config.scriptUrl)) {
    return {
      ok: false,
      code: 'INVALID_CONFIG',
      error: 'GOOGLE_APPS_SCRIPT_URL must be an HTTPS script.google.com Web App URL ending in /exec.',
    };
  }

  const fetchFn = options?.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);

  try {
    const response = await fetchFn(config.scriptUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const contentType = response.headers.get('content-type') || '';
    const rawText = await response.text();
    const htmlResponse =
      contentType.includes('text/html') || /^\s*(?:<!doctype|<html)\b/i.test(rawText);

    if (htmlResponse) {
      return {
        ok: false,
        httpStatus: response.status,
        code: 'AUTH_HTML_RESPONSE',
        htmlResponse: true,
        error:
          'Apps Script returned HTML instead of JSON. Ensure the Web App is deployed with "Who has access: Anyone" and script permissions are authorized.',
      };
    }

    let parsed: Record<string, unknown> | null = null;
    try {
      const candidate = JSON.parse(rawText);
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
        parsed = candidate as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }

    if (!parsed) {
      return {
        ok: false,
        httpStatus: response.status,
        code: 'INVALID_RESPONSE',
        error: 'Apps Script did not return valid JSON.',
      };
    }

    const latestScriptVersionDetected = Boolean(
      parsed.checks && typeof parsed.checks === 'object' && !Array.isArray(parsed.checks)
    );

    // Non-mutating POST auth probe: short submissionId ('probe') fails INVALID_SUBMISSION_ID after secret verification
    // without inserting any spreadsheet row or generating a UUID on latest Code.gs.
    let postAuthProbe:
      | {
          httpStatus?: number;
          ok?: unknown;
          code?: string;
          error?: string;
          secretMatched?: boolean;
          htmlResponse?: boolean;
        }
      | undefined;

    if (latestScriptVersionDetected) {
      try {
        const postRes = await fetchFn(config.scriptUrl, {
          method: 'POST',
          redirect: 'follow',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            submissionId: 'probe',
            ...(config.secret ? { secret: config.secret } : {}),
          }),
          signal: controller.signal,
        });
        const postCt = postRes.headers.get('content-type') || '';
        const postRaw = await postRes.text();
        const postHtml =
          postCt.includes('text/html') || /^\s*(?:<!doctype|<html)\b/i.test(postRaw);
        if (postHtml) {
          postAuthProbe = {
            httpStatus: postRes.status,
            htmlResponse: true,
            code: 'AUTH_HTML_RESPONSE',
            secretMatched: false,
          };
        } else {
          const postJson = JSON.parse(postRaw) as Record<string, unknown>;
          const postCode = typeof postJson.code === 'string' ? postJson.code : undefined;
          const postErr =
            typeof postJson.error === 'string' ? postJson.error.slice(0, 140) : undefined;
          postAuthProbe = {
            httpStatus: postRes.status,
            ok: postJson.ok,
            code: postCode,
            error: postErr,
            htmlResponse: false,
            secretMatched: postCode === 'INVALID_SUBMISSION_ID',
          };
        }
      } catch {
        postAuthProbe = undefined;
      }
    }

    return {
      ok:
        response.ok &&
        parsed.ok === true &&
        (postAuthProbe ? postAuthProbe.secretMatched === true : true),
      httpStatus: response.status,
      status: typeof parsed.status === 'string' ? parsed.status : undefined,
      code: typeof parsed.code === 'string' ? parsed.code : undefined,
      htmlResponse: false,
      latestScriptVersionDetected,
      checks:
        parsed.checks && typeof parsed.checks === 'object' && !Array.isArray(parsed.checks)
          ? (parsed.checks as Record<string, unknown>)
          : undefined,
      error: typeof parsed.error === 'string' ? parsed.error.slice(0, 180) : undefined,
      ...(postAuthProbe ? { postAuthProbe } : {}),
    };
  } catch (err) {
    return {
      ok: false,
      code: err instanceof Error && err.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK_ERROR',
      error: 'Unable to reach Google Apps Script Web App.',
    };
  } finally {
    clearTimeout(timer);
  }
}
