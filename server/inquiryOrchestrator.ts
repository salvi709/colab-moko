import crypto from 'node:crypto';
import type {
  InquiryValidationResult,
  ValidatedInquirySubmission,
} from './inquiryValidator.ts';
import {
  EmailDeliveryError,
  sendInquiryEmail,
  type EmailDeliveryResult,
  type InquiryDeliveryRecord,
} from './emailService.ts';
import {
  GoogleSheetsDeliveryError,
  sendInquiryToGoogleSheets,
  type GoogleSheetsDeliveryResult,
} from './googleSheetsService.ts';
import {
  defaultInquiryLedger,
  type DestinationState,
  type InquiryDeliveryLedger,
  type InquiryLedgerEntry,
} from './inquiryLedger.ts';

export const INQUIRY_ID_PATTERN = /^[a-zA-Z0-9_-]{8,80}$/;

export interface InquiryDeliveryDependencies {
  deliverSheets: (record: InquiryDeliveryRecord) => Promise<GoogleSheetsDeliveryResult>;
  deliverEmail: (record: InquiryDeliveryRecord) => Promise<EmailDeliveryResult>;
  ledger: InquiryDeliveryLedger;
  retryDelayMs?: number;
  now?: () => Date;
}

export interface DualDeliveryOutcome {
  ok: boolean;
  saved: boolean;
  delivered: boolean;
  partialSuccess: boolean;
  statusCode: number;
  inquiryId: string;
  submittedAt: string;
  deduplicated: boolean;
  retryable: boolean;
  provider: 'dual';
  error?: string;
  delivery: {
    sheets: 'succeeded' | 'failed';
    email: 'succeeded' | 'failed';
  };
}

export type EmailDeliveryOutcome = DualDeliveryOutcome;

const DEFAULT_RETRY_DELAY_MS = 350;
const inFlightByKey = new Map<string, Promise<DualDeliveryOutcome>>();

export function normalizeOrGenerateInquiryId(rawId?: string): string {
  if (typeof rawId === 'string') {
    const trimmed = rawId.trim();
    if (INQUIRY_ID_PATTERN.test(trimmed)) {
      return trimmed;
    }
  }
  return `moko_${crypto.randomUUID()}`;
}

export function computeInquiryFingerprint(submission: ValidatedInquirySubmission): string {
  const servicesList =
    submission.selectedServices && submission.selectedServices.length > 0
      ? [...submission.selectedServices].map((s) => s.trim().toLowerCase()).sort().join(',')
      : submission.inquiryType.trim().toLowerCase();

  const normalized = [
    submission.fullName.trim().toLowerCase(),
    submission.email.trim().toLowerCase(),
    submission.phone.replace(/\D/g, ''),
    servicesList,
    (submission.budget ?? '').trim().toLowerCase(),
    (submission.timeline ?? '').trim().toLowerCase(),
    submission.message.replace(/\s+/g, ' ').trim().toLowerCase(),
  ].join('|');

  return crypto.createHash('sha256').update(normalized).digest('hex');
}

function toEmailDeliveryError(err: unknown): EmailDeliveryError {
  if (err instanceof EmailDeliveryError) return err;
  return new EmailDeliveryError('UPSTREAM_ERROR', 'Email delivery failed unexpectedly.', {
    retryable: true,
    statusCode: 502,
  });
}

function toSheetsDeliveryError(err: unknown): GoogleSheetsDeliveryError {
  if (err instanceof GoogleSheetsDeliveryError) return err;
  return new GoogleSheetsDeliveryError(
    'UPSTREAM_ERROR',
    'Google Sheets storage failed unexpectedly.',
    {
      retryable: true,
      statusCode: 502,
    }
  );
}

async function runDestinationWithSingleRetry<T, E extends EmailDeliveryError | GoogleSheetsDeliveryError>(
  inquiryId: string,
  destinationName: 'sheets' | 'email',
  state: DestinationState,
  fn: () => Promise<T>,
  normalizeError: (err: unknown) => E,
  retryDelayMs: number,
  now: () => Date
): Promise<{ ok: true; value: T; state: DestinationState } | { ok: false; state: DestinationState }> {
  const nextState: DestinationState = { ...state };
  const maxAttemptsThisRequest = 2;

  for (let attempt = 1; attempt <= maxAttemptsThisRequest; attempt++) {
    nextState.attempts += 1;
    nextState.lastAttemptAt = now().toISOString();

    try {
      const value = await fn();
      nextState.status = 'succeeded';
      nextState.completedAt = now().toISOString();
      delete nextState.errorCode;
      delete nextState.errorMessage;
      nextState.retryable = false;

      console.info(
        `[inquiry:${inquiryId}] destination=${destinationName} status=succeeded attempts=${nextState.attempts}`
      );
      return { ok: true, value, state: nextState };
    } catch (err) {
      const normalizedErr = normalizeError(err);
      nextState.status = 'failed';
      nextState.errorCode = normalizedErr.code;
      nextState.errorMessage = normalizedErr.message;
      nextState.retryable = normalizedErr.retryable;

      const logFn = normalizedErr.code === 'NOT_CONFIGURED' ? console.info : console.warn;
      logFn(
        `[inquiry:${inquiryId}] destination=${destinationName} status=failed attempt=${nextState.attempts} code=${normalizedErr.code} retryable=${normalizedErr.retryable}`
      );

      if (!normalizedErr.retryable || attempt >= maxAttemptsThisRequest) {
        return { ok: false, state: nextState };
      }

      if (retryDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs * attempt));
      }
    }
  }

  return { ok: false, state: nextState };
}

function buildDualFailureFeedback(entry: InquiryLedgerEntry): {
  statusCode: number;
  retryable: boolean;
  message: string;
} {
  const sheetsState = entry.destinations.sheets;
  const emailState = entry.destinations.email;
  const sheetsOk = sheetsState.status === 'succeeded';
  const emailOk = emailState.status === 'succeeded';

  const sheetsCode = sheetsState.errorCode;
  const emailCode = emailState.errorCode;

  const isConfigOrAuthIssue = (code?: string) =>
    code === 'NOT_CONFIGURED' || code === 'INVALID_CONFIG' || code === 'AUTH_FAILED';

  const isTimeoutIssue = (code?: string) => code === 'TIMEOUT';

  if (sheetsOk && !emailOk) {
    if (isConfigOrAuthIssue(emailCode)) {
      return {
        statusCode: 503,
        retryable: false,
        message:
          'Your inquiry was saved to our Moko Studio log, but email notification could not be sent due to mail configuration. Your details are preserved—please contact a founder directly via WhatsApp.',
      };
    }
    return {
      statusCode: isTimeoutIssue(emailCode) ? 504 : 502,
      retryable: Boolean(emailState.retryable ?? true),
      message:
        'Your inquiry was saved to our studio sheet, but the email notification could not be delivered yet. Click Retry to send the email without creating a duplicate record.',
    };
  }

  if (!sheetsOk && emailOk) {
    if (sheetsCode === 'NOT_CONFIGURED') {
      return {
        statusCode: 503,
        retryable: false,
        message:
          'Your inquiry email was delivered to our inbox, but our spreadsheet log is not configured yet. Your details are preserved and our team has received your email.',
      };
    }
    if (sheetsCode === 'AUTH_FAILED' || sheetsCode === 'INVALID_CONFIG') {
      return {
        statusCode: 503,
        retryable: true,
        message:
          'Your inquiry email reached our studio inbox, but saving to our Google Sheet was rejected due to webhook authorization or configuration. Your details are preserved—click Retry once updated without resending the email.',
      };
    }
    return {
      statusCode: isTimeoutIssue(sheetsCode) ? 504 : 502,
      retryable: Boolean(sheetsState.retryable ?? true),
      message:
        'Your inquiry email reached our studio inbox, but saving to our Google Sheet failed temporarily. Click Retry to record it safely without resending the email.',
    };
  }

  // Both failed
  const bothNonRetryable =
    isConfigOrAuthIssue(sheetsCode) && isConfigOrAuthIssue(emailCode);
  const anyTimeout = isTimeoutIssue(sheetsCode) || isTimeoutIssue(emailCode);
  const anyRetryable = Boolean(sheetsState.retryable || emailState.retryable);

  if (bothNonRetryable) {
    return {
      statusCode: 503,
      retryable: false,
      message:
        'Online inquiry delivery is not fully configured on this server yet. Your details are preserved—please reach a founder directly via WhatsApp or email.',
    };
  }

  if (anyTimeout) {
    return {
      statusCode: 504,
      retryable: true,
      message:
        'Sending your inquiry took longer than expected. Your details are preserved—please click Retry to finish.',
    };
  }

  return {
    statusCode: 502,
    retryable: anyRetryable,
    message:
      'We could not confirm delivery of your inquiry right now. Your details are preserved—please click Retry or reach us directly via WhatsApp.',
  };
}

export async function findVerifiedReusableEntry(
  submission: ValidatedInquirySubmission,
  ledger: InquiryDeliveryLedger = defaultInquiryLedger
): Promise<InquiryLedgerEntry | null> {
  const fingerprint = computeInquiryFingerprint(submission);

  if (submission.inquiryId && INQUIRY_ID_PATTERN.test(submission.inquiryId)) {
    const byId = await ledger.getById(submission.inquiryId);
    if (byId && byId.contentFingerprint === fingerprint) {
      return byId;
    }
  }

  return ledger.findRecentByFingerprint(fingerprint);
}

const DEFAULT_DEPS: InquiryDeliveryDependencies = {
  deliverSheets: sendInquiryToGoogleSheets,
  deliverEmail: sendInquiryEmail,
  ledger: defaultInquiryLedger,
  retryDelayMs: DEFAULT_RETRY_DELAY_MS,
  now: () => new Date(),
};

export async function orchestrateInquirySubmission(
  submission: ValidatedInquirySubmission,
  validation: InquiryValidationResult,
  customDeps?: Partial<InquiryDeliveryDependencies>
): Promise<DualDeliveryOutcome> {
  if (validation.status !== 'ACCEPT') {
    throw new Error('Refused to deliver an inquiry that has not been classified as ACCEPT.');
  }

  const deps: InquiryDeliveryDependencies = {
    ...DEFAULT_DEPS,
    ...customDeps,
  };
  const now = deps.now ?? (() => new Date());
  const retryDelayMs = deps.retryDelayMs ?? DEFAULT_RETRY_DELAY_MS;
  const fingerprint = computeInquiryFingerprint(submission);

  const requestedId =
    submission.inquiryId && INQUIRY_ID_PATTERN.test(submission.inquiryId)
      ? submission.inquiryId
      : null;

  const flightKeyId = requestedId ? `id:${requestedId}` : null;
  const flightKeyFp = `fp:${fingerprint}`;
  const existingFlight =
    (flightKeyId ? inFlightByKey.get(flightKeyId) : undefined) ?? inFlightByKey.get(flightKeyFp);
  if (existingFlight) {
    const result = await existingFlight;
    return { ...result, deduplicated: true };
  }

  const executionPromise = (async (): Promise<DualDeliveryOutcome> => {
    let entry: InquiryLedgerEntry | null = null;
    if (requestedId) {
      const byId = await deps.ledger.getById(requestedId);
      if (byId && byId.contentFingerprint === fingerprint) {
        entry = byId;
      }
    }
    if (!entry) {
      entry = await deps.ledger.findRecentByFingerprint(fingerprint);
    }

    if (
      entry &&
      entry.destinations.sheets.status === 'succeeded' &&
      entry.destinations.email.status === 'succeeded'
    ) {
      if (entry.status !== 'completed') {
        entry.status = 'completed';
        entry.updatedAt = now().toISOString();
        await deps.ledger.save(entry);
      }
      console.info(`[inquiry:${entry.inquiryId}] status=deduplicated_completed`);
      return {
        ok: true,
        saved: true,
        delivered: true,
        partialSuccess: false,
        statusCode: 200,
        inquiryId: entry.inquiryId,
        submittedAt: entry.submittedAt,
        deduplicated: true,
        retryable: false,
        provider: 'dual',
        delivery: {
          sheets: 'succeeded',
          email: 'succeeded',
        },
      };
    }

    const timestamp = now().toISOString();
    if (!entry) {
      const existingConflict = requestedId ? await deps.ledger.getById(requestedId) : null;
      const inquiryId = existingConflict
        ? normalizeOrGenerateInquiryId()
        : normalizeOrGenerateInquiryId(requestedId ?? undefined);

      entry = {
        inquiryId,
        contentFingerprint: fingerprint,
        submittedAt: timestamp,
        updatedAt: timestamp,
        status: 'pending',
        validation: {
          status: 'ACCEPT',
          category: validation.category,
          confidence: validation.confidence,
        },
        destinations: {
          sheets: { status: 'pending', attempts: 0 },
          email: { status: 'pending', attempts: 0 },
        },
      };
      await deps.ledger.save(entry);
    }

    const record: InquiryDeliveryRecord = {
      inquiryId: entry.inquiryId,
      submittedAt: entry.submittedAt,
      fullName: submission.fullName,
      email: submission.email,
      phone: submission.phone,
      inquiryType: submission.inquiryType || validation.category,
      budget: submission.budget ?? '',
      timeline: submission.timeline ?? '',
      message: submission.message,
      inquiryStatus: 'New — Verified',
      aiStatus: 'ACCEPT',
      aiCategory: entry.validation.category,
      aiConfidence: entry.validation.confidence,
    };

    const sheetsAlreadyDone = entry.destinations.sheets.status === 'succeeded';
    const emailAlreadyDone = entry.destinations.email.status === 'succeeded';

    const [sheetsOutcome, emailOutcome] = await Promise.all([
      sheetsAlreadyDone
        ? Promise.resolve({
            ok: true as const,
            value: {
              provider: 'google-apps-script' as const,
              deduplicated: true,
              externalRef: entry.destinations.sheets.externalRef ?? entry.inquiryId,
            },
            state: entry.destinations.sheets,
          })
        : runDestinationWithSingleRetry(
            entry.inquiryId,
            'sheets',
            entry.destinations.sheets,
            () => deps.deliverSheets(record),
            toSheetsDeliveryError,
            retryDelayMs,
            now
          ),
      emailAlreadyDone
        ? Promise.resolve({
            ok: true as const,
            value: {
              provider: 'resend' as const,
              messageId: entry.destinations.email.externalRef ?? entry.inquiryId,
            },
            state: entry.destinations.email,
          })
        : runDestinationWithSingleRetry(
            entry.inquiryId,
            'email',
            entry.destinations.email,
            () => deps.deliverEmail(record),
            toEmailDeliveryError,
            retryDelayMs,
            now
          ),
    ]);

    if (sheetsOutcome.ok && !sheetsAlreadyDone) {
      sheetsOutcome.state.provider = sheetsOutcome.value.provider;
      sheetsOutcome.state.externalRef = sheetsOutcome.value.externalRef;
    }
    if (emailOutcome.ok && !emailAlreadyDone) {
      emailOutcome.state.provider = emailOutcome.value.provider;
      emailOutcome.state.externalRef = emailOutcome.value.messageId;
    }

    entry.destinations.sheets = sheetsOutcome.state;
    entry.destinations.email = emailOutcome.state;
    entry.updatedAt = now().toISOString();

    const bothSucceeded = sheetsOutcome.ok && emailOutcome.ok;
    const partialSuccess = (sheetsOutcome.ok || emailOutcome.ok) && !bothSucceeded;
    entry.status = bothSucceeded ? 'completed' : partialSuccess ? 'partial' : 'pending';
    await deps.ledger.save(entry);

    if (bothSucceeded) {
      const wasRetryCompletion = sheetsAlreadyDone || emailAlreadyDone;
      console.info(
        `[inquiry:${entry.inquiryId}] status=completed sheets=succeeded email=succeeded retryCompletion=${wasRetryCompletion}`
      );
      return {
        ok: true,
        saved: true,
        delivered: true,
        partialSuccess: false,
        statusCode: wasRetryCompletion ? 200 : 201,
        inquiryId: entry.inquiryId,
        submittedAt: entry.submittedAt,
        deduplicated: false,
        retryable: false,
        provider: 'dual',
        delivery: {
          sheets: 'succeeded',
          email: 'succeeded',
        },
      };
    }

    const feedback = buildDualFailureFeedback(entry);
    const failedCodes = [
      !sheetsOutcome.ok ? entry.destinations.sheets.errorCode : null,
      !emailOutcome.ok ? entry.destinations.email.errorCode : null,
    ].filter(Boolean);
    const onlyUnconfigured =
      failedCodes.length > 0 && failedCodes.every((code) => code === 'NOT_CONFIGURED');
    const summaryLogFn = onlyUnconfigured ? console.info : console.warn;
    summaryLogFn(
      `[inquiry:${entry.inquiryId}] status=${entry.status} sheets=${entry.destinations.sheets.status}(${entry.destinations.sheets.errorCode ?? 'ok'}) email=${entry.destinations.email.status}(${entry.destinations.email.errorCode ?? 'ok'}) retryable=${feedback.retryable}`
    );

    return {
      ok: false,
      saved: false,
      delivered: false,
      partialSuccess,
      statusCode: feedback.statusCode,
      inquiryId: entry.inquiryId,
      submittedAt: entry.submittedAt,
      deduplicated: false,
      retryable: feedback.retryable,
      provider: 'dual',
      error: feedback.message,
      delivery: {
        sheets: sheetsOutcome.ok ? 'succeeded' : 'failed',
        email: emailOutcome.ok ? 'succeeded' : 'failed',
      },
    };
  })();

  if (flightKeyId) inFlightByKey.set(flightKeyId, executionPromise);
  inFlightByKey.set(flightKeyFp, executionPromise);

  try {
    return await executionPromise;
  } finally {
    if (flightKeyId && inFlightByKey.get(flightKeyId) === executionPromise) {
      inFlightByKey.delete(flightKeyId);
    }
    if (inFlightByKey.get(flightKeyFp) === executionPromise) {
      inFlightByKey.delete(flightKeyFp);
    }
  }
}

export const deliverInquiryByEmail = orchestrateInquirySubmission;
