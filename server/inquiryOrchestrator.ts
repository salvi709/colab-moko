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
  defaultInquiryLedger,
  type DestinationState,
  type InquiryDeliveryLedger,
  type InquiryLedgerEntry,
} from './inquiryLedger.ts';

export const INQUIRY_ID_PATTERN = /^[a-zA-Z0-9_-]{8,80}$/;

export interface InquiryDeliveryDependencies {
  deliverEmail: (record: InquiryDeliveryRecord) => Promise<EmailDeliveryResult>;
  ledger: InquiryDeliveryLedger;
  retryDelayMs?: number;
  now?: () => Date;
}

export interface EmailDeliveryOutcome {
  ok: boolean;
  saved: boolean;
  statusCode: number;
  inquiryId: string;
  submittedAt: string;
  deduplicated: boolean;
  retryable: boolean;
  provider?: 'resend';
  error?: string;
  delivery: {
    email: 'succeeded' | 'failed';
  };
}

const DEFAULT_RETRY_DELAY_MS = 350;
const inFlightByKey = new Map<string, Promise<EmailDeliveryOutcome>>();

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
  const normalized = [
    submission.fullName.trim().toLowerCase(),
    submission.email.trim().toLowerCase(),
    submission.phone.replace(/\D/g, ''),
    submission.inquiryType.trim().toLowerCase(),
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

async function runEmailWithSingleRetry(
  inquiryId: string,
  state: DestinationState,
  fn: () => Promise<EmailDeliveryResult>,
  retryDelayMs: number,
  now: () => Date
): Promise<
  { ok: true; value: EmailDeliveryResult; state: DestinationState } | { ok: false; state: DestinationState }
> {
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
        `[inquiry:${inquiryId}] destination=email provider=${value.provider} status=succeeded attempts=${nextState.attempts}`
      );
      return { ok: true, value, state: nextState };
    } catch (err) {
      const normalizedErr = toEmailDeliveryError(err);
      nextState.status = 'failed';
      nextState.errorCode = normalizedErr.code;
      nextState.errorMessage = normalizedErr.message;
      nextState.retryable = normalizedErr.retryable;

      console.warn(
        `[inquiry:${inquiryId}] destination=email status=failed attempt=${nextState.attempts} code=${normalizedErr.code} retryable=${normalizedErr.retryable}`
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

function buildEmailFailureFeedback(entry: InquiryLedgerEntry): {
  statusCode: number;
  retryable: boolean;
  message: string;
} {
  const emailState = entry.destinations.email;
  const errCode = emailState.errorCode;

  if (errCode === 'NOT_CONFIGURED' || errCode === 'INVALID_CONFIG') {
    return {
      statusCode: 503,
      retryable: false,
      message:
        'Our email delivery configuration is incomplete right now. Your details are preserved—please try again shortly or reach a founder directly via WhatsApp.',
    };
  }

  if (errCode === 'AUTH_FAILED') {
    return {
      statusCode: 503,
      retryable: false,
      message:
        'Our email service authorization needs attention before inquiries can be delivered. Your details are preserved—please contact a founder directly via WhatsApp.',
    };
  }

  if (errCode === 'TIMEOUT') {
    return {
      statusCode: 504,
      retryable: true,
      message:
        'Sending your inquiry took longer than expected. Your details are preserved—please click Send Inquiry to try again.',
    };
  }

  return {
    statusCode: 502,
    retryable: Boolean(emailState.retryable ?? true),
    message:
      'Your inquiry passed verification, but we hit a temporary issue delivering it to our inbox. Your details are preserved—please try again in a moment.',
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
  deliverEmail: sendInquiryEmail,
  ledger: defaultInquiryLedger,
  retryDelayMs: DEFAULT_RETRY_DELAY_MS,
  now: () => new Date(),
};

export async function deliverInquiryByEmail(
  submission: ValidatedInquirySubmission,
  validation: InquiryValidationResult,
  customDeps?: Partial<InquiryDeliveryDependencies>
): Promise<EmailDeliveryOutcome> {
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

  const executionPromise = (async (): Promise<EmailDeliveryOutcome> => {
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

    if (entry && entry.destinations.email.status === 'succeeded') {
      if (entry.status !== 'completed') {
        entry.status = 'completed';
        entry.updatedAt = now().toISOString();
        await deps.ledger.save(entry);
      }
      console.info(`[inquiry:${entry.inquiryId}] status=deduplicated_completed`);
      return {
        ok: true,
        saved: true,
        statusCode: 200,
        inquiryId: entry.inquiryId,
        submittedAt: entry.submittedAt,
        deduplicated: true,
        retryable: false,
        provider: 'resend',
        delivery: {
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

    const emailOutcome = await runEmailWithSingleRetry(
      entry.inquiryId,
      entry.destinations.email,
      () => deps.deliverEmail(record),
      retryDelayMs,
      now
    );

    if (emailOutcome.ok) {
      emailOutcome.state.provider = emailOutcome.value.provider;
      emailOutcome.state.externalRef = emailOutcome.value.messageId;
    }

    entry.destinations.email = emailOutcome.state;
    entry.updatedAt = now().toISOString();
    entry.status = emailOutcome.ok ? 'completed' : 'pending';
    await deps.ledger.save(entry);

    if (emailOutcome.ok) {
      console.info(`[inquiry:${entry.inquiryId}] status=completed provider=resend`);
      return {
        ok: true,
        saved: true,
        statusCode: 201,
        inquiryId: entry.inquiryId,
        submittedAt: entry.submittedAt,
        deduplicated: false,
        retryable: false,
        provider: emailOutcome.value.provider,
        delivery: {
          email: 'succeeded',
        },
      };
    }

    const feedback = buildEmailFailureFeedback(entry);
    console.warn(
      `[inquiry:${entry.inquiryId}] status=failed code=${entry.destinations.email.errorCode ?? 'UNKNOWN'} retryable=${feedback.retryable}`
    );

    return {
      ok: false,
      saved: false,
      statusCode: feedback.statusCode,
      inquiryId: entry.inquiryId,
      submittedAt: entry.submittedAt,
      deduplicated: false,
      retryable: feedback.retryable,
      error: feedback.message,
      delivery: {
        email: 'failed',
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
