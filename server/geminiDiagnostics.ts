export interface SafeGeminiErrorInfo {
  httpStatus: number;
  providerStatus: string;
  providerReason: string;
  safeSummary: string;
  isInvalidApiKey: boolean;
}

const PLACEHOLDER_KEY_PATTERN =
  /^(?:your[_-].*|replace[_-].*|placeholder.*|changeme|example|<[^>]+>)$/i;

export function getConfiguredGeminiApiKey(): string | null {
  const raw = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!raw || PLACEHOLDER_KEY_PATTERN.test(raw)) {
    return null;
  }
  return raw;
}

export function extractSafeGeminiErrorInfo(err: unknown): SafeGeminiErrorInfo {
  const rawStatus =
    err && typeof err === 'object' && 'status' in err && typeof err.status === 'number'
      ? err.status
      : 502;

  const rawMessage =
    err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
      ? err.message
      : '';

  let providerStatus = '';
  let providerReason = '';
  let innerMessage = rawMessage;

  const jsonStart = rawMessage.indexOf('{');
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(rawMessage.slice(jsonStart)) as {
        error?: {
          code?: unknown;
          status?: unknown;
          message?: unknown;
          details?: Array<{ reason?: unknown }>;
        };
      };
      if (typeof parsed?.error?.status === 'string') {
        providerStatus = parsed.error.status;
      }
      if (typeof parsed?.error?.message === 'string') {
        innerMessage = parsed.error.message;
      }
      const firstReason = parsed?.error?.details?.find((d) => typeof d?.reason === 'string')?.reason;
      if (typeof firstReason === 'string') {
        providerReason = firstReason;
      }
    } catch {
      // Keep raw message if not JSON-wrapped
    }
  }

  // Never risk echoing an API key in diagnostic logs
  const scrubbedMessage = innerMessage
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]')
    .replace(/key=[^&\s"']+/gi, 'key=[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220);

  const isInvalidApiKey =
    providerReason === 'API_KEY_INVALID' ||
    /api[_\s]*key[_\s]*not[_\s]*valid|api_key_invalid|invalid[_\s]*api[_\s]*key/i.test(
      `${providerReason} ${scrubbedMessage}`
    );

  return {
    httpStatus: rawStatus,
    providerStatus: providerStatus || (rawStatus === 403 ? 'PERMISSION_DENIED' : 'UNKNOWN'),
    providerReason,
    safeSummary: scrubbedMessage || `HTTP ${rawStatus}`,
    isInvalidApiKey,
  };
}
