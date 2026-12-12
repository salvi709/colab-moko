import { getEmailDeliveryConfig, type EmailDeliveryConfig } from './contactConfig.ts';

export type EmailErrorCode =
  | 'NOT_CONFIGURED'
  | 'INVALID_CONFIG'
  | 'AUTH_FAILED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'UPSTREAM_ERROR';

export class EmailDeliveryError extends Error {
  readonly code: EmailErrorCode;
  readonly retryable: boolean;
  readonly statusCode: number;

  constructor(
    code: EmailErrorCode,
    message: string,
    options?: { retryable?: boolean; statusCode?: number }
  ) {
    super(message);
    this.name = 'EmailDeliveryError';
    this.code = code;
    this.retryable = options?.retryable ?? false;
    this.statusCode = options?.statusCode ?? 502;
  }
}

export interface InquiryDeliveryRecord {
  inquiryId: string;
  submittedAt: string;
  fullName: string;
  email: string;
  phone: string;
  inquiryType: string;
  budget: string;
  timeline: string;
  message: string;
  inquiryStatus: string;
  aiStatus: 'ACCEPT';
  aiCategory: string;
  aiConfidence: number;
}

export interface EmailDeliveryResult {
  provider: 'resend';
  messageId: string;
}

export interface SendInquiryEmailOptions {
  fetchFn?: typeof fetch;
  configOverride?: EmailDeliveryConfig;
}

const RESEND_API_URL = 'https://api.resend.com/emails';
const EMAIL_TIMEOUT_MS = 10_000;
export const EMAIL_SUBJECT = 'New Project Inquiry | Moko Studio';
const STRICT_EMAIL_PATTERN = /^[^\s@<>"'\r\n]+@[^\s@<>"'\r\n]+\.[^\s@<>"'\r\n]{2,}$/;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\u0000]/g, '').trim();
}

function sanitizeAddressForHeader(email: string): string | null {
  const cleaned = sanitizeHeaderValue(email).replace(/[<>"]/g, '');
  return STRICT_EMAIL_PATTERN.test(cleaned) ? cleaned : null;
}

function formatSubmissionTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const formatted = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'full',
    timeStyle: 'long',
    timeZone: 'UTC',
  }).format(date);
  return `${formatted} (${isoString})`;
}

export function buildInquiryEmailBodies(record: InquiryDeliveryRecord): {
  subject: string;
  text: string;
  html: string;
} {
  const formattedDate = formatSubmissionTimestamp(record.submittedAt);
  const service = record.inquiryType || record.aiCategory || 'General Studio Inquiry';
  const phoneDisplay = record.phone.trim() || 'Not provided';
  const budgetDisplay = record.budget.trim() || 'Not provided';
  const timelineDisplay = record.timeline.trim() || 'Not provided';

  const text = [
    'NEW PROJECT INQUIRY | MOKO STUDIO',
    '=================================',
    '',
    `Full Name:             ${record.fullName}`,
    `Email Address:         ${record.email}`,
    `Contact Number:        ${phoneDisplay}`,
    `Service Interested In: ${service}`,
    `Estimated Budget:      ${budgetDisplay}`,
    `Project Timeline:      ${timelineDisplay}`,
    `Submitted At:          ${formattedDate}`,
    `Reference ID:          ${record.inquiryId}`,
    '',
    'Project Description:',
    '--------------------',
    record.message,
    '',
    `Hit Reply in your inbox to respond directly to ${record.email}.`,
  ].join('\r\n');

  const safeName = escapeHtml(record.fullName);
  const safeEmail = escapeHtml(record.email);
  const safePhone = escapeHtml(phoneDisplay);
  const safeService = escapeHtml(service);
  const safeBudget = escapeHtml(budgetDisplay);
  const safeTimeline = escapeHtml(timelineDisplay);
  const safeDate = escapeHtml(formattedDate);
  const safeStatus = escapeHtml(record.inquiryStatus);
  const safeId = escapeHtml(record.inquiryId);
  const safeMessageHtml = escapeHtml(record.message).replace(/\r?\n/g, '<br />');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(EMAIL_SUBJECT)}</title>
</head>
<body style="margin:0;padding:24px;background-color:#F4F4F1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background-color:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E5E5E0;">
    <tr>
      <td style="background-color:#111111;padding:28px 32px;color:#FAFAF9;">
        <p style="margin:0 0 8px 0;font-family:'Courier New',monospace;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#E11D48;">
          MOKO STUDIO &middot; PROJECT INQUIRY
        </p>
        <h1 style="margin:0;font-size:22px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:#FFFFFF;">
          New Project Inquiry
        </h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;width:175px;font-size:11px;font-family:'Courier New',monospace;text-transform:uppercase;letter-spacing:0.08em;color:#737373;vertical-align:top;">
              Full Name
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:15px;font-weight:600;color:#111111;">
              ${safeName}
            </td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:11px;font-family:'Courier New',monospace;text-transform:uppercase;letter-spacing:0.08em;color:#737373;vertical-align:top;">
              Email Address
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:15px;color:#E11D48;font-weight:500;">
              ${safeEmail}
            </td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:11px;font-family:'Courier New',monospace;text-transform:uppercase;letter-spacing:0.08em;color:#737373;vertical-align:top;">
              Contact Number
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:15px;color:#111111;">
              ${safePhone}
            </td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:11px;font-family:'Courier New',monospace;text-transform:uppercase;letter-spacing:0.08em;color:#737373;vertical-align:top;">
              Service Requested
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:15px;font-weight:500;color:#111111;">
              ${safeService}
            </td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:11px;font-family:'Courier New',monospace;text-transform:uppercase;letter-spacing:0.08em;color:#737373;vertical-align:top;">
              Estimated Budget
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:15px;color:#111111;">
              ${safeBudget}
            </td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:11px;font-family:'Courier New',monospace;text-transform:uppercase;letter-spacing:0.08em;color:#737373;vertical-align:top;">
              Project Timeline
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:15px;color:#111111;">
              ${safeTimeline}
            </td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:11px;font-family:'Courier New',monospace;text-transform:uppercase;letter-spacing:0.08em;color:#737373;vertical-align:top;">
              Submitted
            </td>
            <td style="padding:10px 0;border-bottom:1px solid #EFEFED;font-size:13px;color:#525252;">
              ${safeDate}
            </td>
          </tr>
        </table>

        <div style="margin-top:24px;padding:18px 20px;background-color:#FAFAF9;border:1px solid #EAEAE5;border-radius:14px;">
          <p style="margin:0 0 8px 0;font-family:'Courier New',monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#0F766E;">
            Project Description
          </p>
          <p style="margin:0;font-size:15px;line-height:1.65;color:#111111;">
            ${safeMessageHtml}
          </p>
        </div>

        <p style="margin:20px 0 0 0;font-size:13px;line-height:1.5;color:#525252;">
          Hit <strong>Reply</strong> directly in your inbox to respond to <span style="color:#111111;font-weight:600;">${safeEmail}</span>.
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 32px;background-color:#FAFAF9;border-top:1px solid #EFEFED;font-family:'Courier New',monospace;font-size:11px;color:#737373;">
        Status: ${safeStatus} &nbsp;&middot;&nbsp; Ref: ${safeId}
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: EMAIL_SUBJECT, text, html };
}

function mapResendHttpError(status: number, bodyMessage?: string): EmailDeliveryError {
  if (status === 401 || status === 403) {
    return new EmailDeliveryError(
      'AUTH_FAILED',
      `Resend rejected credentials (${status}). Verify RESEND_API_KEY and RESEND_FROM_EMAIL.`,
      { retryable: false, statusCode: 503 }
    );
  }
  if (status === 400 || status === 422) {
    const detail = bodyMessage ? ` (${bodyMessage})` : '';
    return new EmailDeliveryError(
      'INVALID_CONFIG',
      `Resend rejected the email configuration (${status})${detail}. Verify RESEND_FROM_EMAIL and INQUIRY_RECIPIENT_EMAIL.`,
      { retryable: false, statusCode: 503 }
    );
  }
  if (status === 429) {
    return new EmailDeliveryError('RATE_LIMITED', 'Resend API rate limit exceeded (429).', {
      retryable: true,
      statusCode: 502,
    });
  }
  const retryable = status >= 500;
  return new EmailDeliveryError('UPSTREAM_ERROR', `Resend API returned status ${status}.`, {
    retryable,
    statusCode: retryable ? 502 : 503,
  });
}

export async function sendInquiryEmail(
  record: InquiryDeliveryRecord,
  options?: SendInquiryEmailOptions
): Promise<EmailDeliveryResult> {
  if (record.aiStatus !== 'ACCEPT') {
    throw new EmailDeliveryError(
      'INVALID_CONFIG',
      'Refused to email an inquiry that has not been classified as ACCEPT.',
      { retryable: false, statusCode: 422 }
    );
  }

  const config = options?.configOverride ?? getEmailDeliveryConfig();
  if (config.configured === false) {
    throw new EmailDeliveryError('NOT_CONFIGURED', config.missingReason, {
      retryable: false,
      statusCode: 503,
    });
  }

  const safeTo = sanitizeAddressForHeader(config.recipientEmail);
  if (!safeTo) {
    throw new EmailDeliveryError('INVALID_CONFIG', 'Configured recipient email is invalid.', {
      retryable: false,
      statusCode: 503,
    });
  }

  const safeReplyTo = sanitizeAddressForHeader(record.email);
  if (!safeReplyTo) {
    throw new EmailDeliveryError('INVALID_CONFIG', 'Visitor email address is invalid.', {
      retryable: false,
      statusCode: 400,
    });
  }

  const { subject, text, html } = buildInquiryEmailBodies(record);
  const fetchFn = options?.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);

  try {
    const response = await fetchFn(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        from: config.fromHeader,
        to: [safeTo],
        reply_to: safeReplyTo,
        subject,
        html,
        text,
        headers: {
          'X-Moko-Inquiry-ID': sanitizeHeaderValue(record.inquiryId),
        },
      }),
      signal: controller.signal,
    });

    const payload = (await response.json().catch(() => null)) as
      | { id?: unknown; message?: unknown }
      | null;

    if (!response.ok) {
      const upstreamMsg =
        payload && typeof payload.message === 'string'
          ? payload.message.slice(0, 140)
          : undefined;
      throw mapResendHttpError(response.status, upstreamMsg);
    }

    const messageId =
      payload && typeof payload.id === 'string' && payload.id.trim() ? payload.id.trim() : '';

    if (!messageId) {
      throw new EmailDeliveryError(
        'UPSTREAM_ERROR',
        'Resend did not return an accepted message ID.',
        { retryable: true, statusCode: 502 }
      );
    }

    return {
      provider: 'resend',
      messageId,
    };
  } catch (err) {
    if (err instanceof EmailDeliveryError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new EmailDeliveryError('TIMEOUT', 'Resend email request timed out.', {
        retryable: true,
        statusCode: 504,
      });
    }
    throw new EmailDeliveryError('UPSTREAM_ERROR', 'Unable to reach Resend email service.', {
      retryable: true,
      statusCode: 502,
    });
  } finally {
    clearTimeout(timer);
  }
}
