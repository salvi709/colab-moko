import { getConfiguredGeminiApiKey } from './geminiDiagnostics.ts';
import {
  getConfiguredOpenRouterApiKey,
  getConfiguredOpenRouterModel,
} from './mokoChatService.ts';

export const WHATSAPP_DEFAULT_MESSAGE =
  "Hey Moko Studio! I'm interested in discussing a project. I'd like to know more about your services.";

const DEFAULT_STUDIO_EMAIL = 'mokostudio123@gmail.com';
const DEFAULT_FOUNDER_01_NUMBER = '+919922662787';
const DEFAULT_FOUNDER_02_NUMBER = '+919552407124';

export interface PublicFounderContact {
  id: 'founder-01' | 'founder-02';
  shortLabel: string;
  name: string;
  role: string;
  whatsappLabel: string;
  callLabel: string;
  displayNumber: string | null;
  whatsappUrl: string | null;
  telUrl: string | null;
}

export interface PublicContactConfig {
  email: string | null;
  founders: [PublicFounderContact, PublicFounderContact];
}

export type EmailDeliveryConfig =
  | {
      configured: true;
      provider: 'resend';
      recipientEmail: string;
      fromHeader: string;
      apiKey: string;
    }
  | {
      configured: false;
      provider: 'unconfigured';
      missingReason: string;
    };

export type GoogleSheetsDeliveryConfig =
  | {
      configured: true;
      provider: 'google-apps-script';
      scriptUrl: string;
      secret?: string;
    }
  | {
      configured: false;
      provider: 'unconfigured';
      missingReason: string;
    };

const OBVIOUS_PLACEHOLDER_PATTERNS = [
  /^0+$/,
  /^1+$/,
  /^9+$/,
  /^1234567890?$/,
  /^9876543210?$/,
  /^1112223334?$/,
  /^0123456789$/,
];

const PLACEHOLDER_TEXT_PATTERN = /(replace|placeholder|example|your_|changeme|xxxx|todo)/i;
const PLACEHOLDER_SECRET_PATTERN =
  /^(your[_-].*|replace[_-].*|placeholder.*|changeme|example|<[^>]+>)$/i;
const STRICT_EMAIL_PATTERN = /^[^\s@<>"'\r\n]+@[^\s@<>"'\r\n]+\.[^\s@<>"'\r\n]{2,}$/;

function envTrim(name: string): string {
  return process.env[name]?.trim() ?? '';
}

function isPlaceholderSecret(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    PLACEHOLDER_SECRET_PATTERN.test(trimmed) ||
    /(replace_with|your_resend_|your_api_)/i.test(trimmed)
  );
}

export function isValidConfiguredDigits(digits: string): boolean {
  if (digits.length < 7 || digits.length > 15) return false;
  if (digits.startsWith('0')) return false;
  return !OBVIOUS_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(digits));
}

function normalizeDialDigits(rawNumber: string): { digits: string; hadPlus: boolean } | null {
  const trimmed = rawNumber.trim();
  if (!trimmed || PLACEHOLDER_TEXT_PATTERN.test(trimmed)) return null;
  if (/[a-zA-Z]/.test(trimmed)) return null;
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;

  const digits = trimmed.replace(/\D/g, '');
  if (!isValidConfiguredDigits(digits)) return null;

  // Prefix Indian mobile numbers entered as 10 digits so wa.me and tel: work globally
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return { digits: `91${digits}`, hadPlus: true };
  }

  return { digits, hadPlus: trimmed.startsWith('+') };
}

export function formatDisplayPhone(rawNumber: string): string | null {
  const normalized = normalizeDialDigits(rawNumber);
  if (!normalized) return null;
  const { digits, hadPlus } = normalized;
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `${hadPlus ? '+' : ''}${digits}`;
}

export function normalizeWhatsAppUrl(
  rawNumber: string,
  message = WHATSAPP_DEFAULT_MESSAGE
): string | null {
  const normalized = normalizeDialDigits(rawNumber);
  if (!normalized) return null;

  return `https://wa.me/${normalized.digits}?text=${encodeURIComponent(message)}`;
}

export function normalizeTelUrl(rawNumber: string): string | null {
  const normalized = normalizeDialDigits(rawNumber);
  if (!normalized) return null;

  return `tel:${normalized.hadPlus ? '+' : ''}${normalized.digits}`;
}

export function sanitizeHeaderEmail(rawEmail: string): string | null {
  const trimmed = rawEmail.trim();
  if (!trimmed || /[\r\n\u0000]/.test(trimmed)) return null;
  if (PLACEHOLDER_TEXT_PATTERN.test(trimmed)) return null;
  return STRICT_EMAIL_PATTERN.test(trimmed) ? trimmed : null;
}

function sanitizeResendFromHeader(rawFrom: string): string | null {
  const trimmed = rawFrom.replace(/[\r\n\u0000]/g, '').trim();
  if (!trimmed || PLACEHOLDER_TEXT_PATTERN.test(trimmed)) return null;

  const angleMatch = /^([^<>"]{1,80})<\s*([^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+)\s*>$/.exec(trimmed);
  if (angleMatch) {
    const displayName = angleMatch[1].trim();
    const emailPart = sanitizeHeaderEmail(angleMatch[2]);
    if (!emailPart) return null;
    return displayName ? `${displayName} <${emailPart}>` : emailPart;
  }

  const plainEmail = sanitizeHeaderEmail(trimmed);
  return plainEmail ? `Moko Studio <${plainEmail}>` : null;
}

export function resolveInquiryRecipientEmail(): string | null {
  const configured = envTrim('INQUIRY_RECIPIENT_EMAIL');
  if (configured) {
    return sanitizeHeaderEmail(configured);
  }
  return DEFAULT_STUDIO_EMAIL;
}

export function getGoogleSheetsDeliveryConfig(): GoogleSheetsDeliveryConfig {
  const rawUrl = envTrim('GOOGLE_APPS_SCRIPT_URL');
  if (!rawUrl || isPlaceholderSecret(rawUrl)) {
    return {
      configured: false,
      provider: 'unconfigured',
      missingReason: 'GOOGLE_APPS_SCRIPT_URL is not configured.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      configured: false,
      provider: 'unconfigured',
      missingReason:
        'GOOGLE_APPS_SCRIPT_URL must be a valid HTTPS Apps Script Web App URL ending in /exec.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isAllowedHost =
    host === 'script.google.com' || host === 'script.googleusercontent.com';
  if (parsed.protocol !== 'https:' || !isAllowedHost || !parsed.pathname.endsWith('/exec')) {
    return {
      configured: false,
      provider: 'unconfigured',
      missingReason:
        'GOOGLE_APPS_SCRIPT_URL must be an HTTPS script.google.com URL ending in /exec.',
    };
  }

  const rawSecret = envTrim('GOOGLE_APPS_SCRIPT_SECRET');
  const secret = rawSecret && !isPlaceholderSecret(rawSecret) ? rawSecret : undefined;

  return {
    configured: true,
    provider: 'google-apps-script',
    scriptUrl: rawUrl,
    ...(secret ? { secret } : {}),
  };
}

export function getEmailDeliveryConfig(): EmailDeliveryConfig {
  const recipientEmail = resolveInquiryRecipientEmail();
  if (!recipientEmail) {
    return {
      configured: false,
      provider: 'unconfigured',
      missingReason:
        'INQUIRY_RECIPIENT_EMAIL is not configured with a valid destination Gmail address.',
    };
  }

  const resendApiKey = envTrim('RESEND_API_KEY');
  if (!resendApiKey || isPlaceholderSecret(resendApiKey)) {
    return {
      configured: false,
      provider: 'unconfigured',
      missingReason: 'RESEND_API_KEY is not configured.',
    };
  }

  const rawFrom = envTrim('RESEND_FROM_EMAIL');
  if (rawFrom) {
    const validatedFrom = sanitizeResendFromHeader(rawFrom);
    if (!validatedFrom) {
      return {
        configured: false,
        provider: 'unconfigured',
        missingReason:
          'RESEND_FROM_EMAIL is invalid. Provide an address like "Moko Studio <inquiries@yourdomain.com>".',
      };
    }
    return {
      configured: true,
      provider: 'resend',
      recipientEmail,
      fromHeader: validatedFrom,
      apiKey: resendApiKey,
    };
  }

  return {
    configured: true,
    provider: 'resend',
    recipientEmail,
    fromHeader: 'Moko Studio <onboarding@resend.dev>',
    apiKey: resendApiKey,
  };
}

export function getPublicContactConfig(): PublicContactConfig {
  const configuredEmail =
    resolveInquiryRecipientEmail() ??
    sanitizeHeaderEmail(envTrim('STUDIO_CONTACT_EMAIL')) ??
    DEFAULT_STUDIO_EMAIL;

  const founder1WhatsappRaw =
    envTrim('FOUNDER_01_WHATSAPP') ||
    envTrim('VITE_FOUNDER_01_WHATSAPP') ||
    DEFAULT_FOUNDER_01_NUMBER;
  const founder2WhatsappRaw =
    envTrim('FOUNDER_02_WHATSAPP') ||
    envTrim('VITE_FOUNDER_02_WHATSAPP') ||
    DEFAULT_FOUNDER_02_NUMBER;
  const founder1PhoneRaw =
    envTrim('FOUNDER_01_PHONE') ||
    envTrim('VITE_FOUNDER_01_PHONE') ||
    DEFAULT_FOUNDER_01_NUMBER;
  const founder2PhoneRaw =
    envTrim('FOUNDER_02_PHONE') ||
    envTrim('VITE_FOUNDER_02_PHONE') ||
    DEFAULT_FOUNDER_02_NUMBER;

  return {
    email: configuredEmail,
    founders: [
      {
        id: 'founder-01',
        shortLabel: 'Founder 01',
        name: 'Prajwal Khandve',
        role: 'Brand & Graphic Systems',
        whatsappLabel: 'WhatsApp — Founder 01',
        callLabel: 'Call — Founder 01',
        displayNumber: formatDisplayPhone(founder1PhoneRaw) ?? formatDisplayPhone(founder1WhatsappRaw),
        whatsappUrl: normalizeWhatsAppUrl(founder1WhatsappRaw),
        telUrl: normalizeTelUrl(founder1PhoneRaw),
      },
      {
        id: 'founder-02',
        shortLabel: 'Founder 02',
        name: 'Sarthak Salvi',
        role: 'Web Engineering & Motion',
        whatsappLabel: 'WhatsApp — Founder 02',
        callLabel: 'Call — Founder 02',
        displayNumber: formatDisplayPhone(founder2PhoneRaw) ?? formatDisplayPhone(founder2WhatsappRaw),
        whatsappUrl: normalizeWhatsAppUrl(founder2WhatsappRaw),
        telUrl: normalizeTelUrl(founder2PhoneRaw),
      },
    ],
  };
}

export function getIntegrationStatus() {
  const emailDelivery = getEmailDeliveryConfig();
  const sheetsDelivery = getGoogleSheetsDeliveryConfig();
  const contacts = getPublicContactConfig();
  const openrouterConfigured = Boolean(getConfiguredOpenRouterApiKey());
  const geminiConfigured = Boolean(getConfiguredGeminiApiKey());

  let chatModel: string | null = null;
  let chatModelError: string | undefined;
  if (openrouterConfigured) {
    try {
      chatModel = getConfiguredOpenRouterModel();
    } catch (err) {
      chatModelError = err instanceof Error ? err.message : 'Invalid OPENROUTER_MODEL';
    }
  } else if (geminiConfigured) {
    chatModel = 'gemini-3.5-flash-lite';
  } else {
    try {
      chatModel = getConfiguredOpenRouterModel();
    } catch (err) {
      chatModelError = err instanceof Error ? err.message : 'Invalid OPENROUTER_MODEL';
    }
  }

  const aiProvider = openrouterConfigured
    ? 'openrouter'
    : geminiConfigured
      ? 'gemini'
      : 'unconfigured';

  return {
    aiConfigured: (openrouterConfigured && !chatModelError) || geminiConfigured,
    aiProvider,
    chatModel,
    ...(chatModelError ? { chatModelError } : {}),
    inquiryAiConfigured: geminiConfigured || (openrouterConfigured && !chatModelError),
    aiEnhancementModel: geminiConfigured ? 'gemini-3.5-flash-lite' : chatModel,
    sheetsConfigured: sheetsDelivery.configured,
    sheetsProvider: sheetsDelivery.provider,
    sheetsSecretConfigured: Boolean(sheetsDelivery.configured && sheetsDelivery.secret),
    ...(sheetsDelivery.configured === false ? { sheetsReason: sheetsDelivery.missingReason } : {}),
    emailConfigured: emailDelivery.configured,
    emailProvider: emailDelivery.provider,
    recipientConfigured: Boolean(resolveInquiryRecipientEmail()),
    fromConfigured: Boolean(envTrim('RESEND_FROM_EMAIL')),
    ...(emailDelivery.configured === false ? { emailReason: emailDelivery.missingReason } : {}),
    founderContactsConfigured: {
      founder01Whatsapp: Boolean(contacts.founders[0].whatsappUrl),
      founder02Whatsapp: Boolean(contacts.founders[1].whatsappUrl),
      founder01Phone: Boolean(contacts.founders[0].telUrl),
      founder02Phone: Boolean(contacts.founders[1].telUrl),
    },
  };
}
