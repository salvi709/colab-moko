export const WHATSAPP_DEFAULT_MESSAGE =
  "Hey Moko Studio! I'm interested in discussing a project. I'd like to know more about your services.";

export interface PublicFounderContact {
  id: 'founder-01' | 'founder-02';
  shortLabel: string;
  name: string;
  role: string;
  whatsappLabel: string;
  callLabel: string;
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

export function normalizeWhatsAppUrl(
  rawNumber: string,
  message = WHATSAPP_DEFAULT_MESSAGE
): string | null {
  const trimmed = rawNumber.trim();
  if (!trimmed || PLACEHOLDER_TEXT_PATTERN.test(trimmed)) return null;
  if (/[a-zA-Z]/.test(trimmed)) return null;

  const digits = trimmed.replace(/\D/g, '');
  if (!isValidConfiguredDigits(digits)) return null;

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function normalizeTelUrl(rawNumber: string): string | null {
  const trimmed = rawNumber.trim();
  if (!trimmed || PLACEHOLDER_TEXT_PATTERN.test(trimmed)) return null;
  if (/[a-zA-Z]/.test(trimmed)) return null;
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;

  const digits = trimmed.replace(/\D/g, '');
  if (!isValidConfiguredDigits(digits)) return null;

  const prefix = trimmed.startsWith('+') ? '+' : '';
  return `tel:${prefix}${digits}`;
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
  return sanitizeHeaderEmail(envTrim('INQUIRY_RECIPIENT_EMAIL'));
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
    null;

  const founder1WhatsappRaw =
    envTrim('FOUNDER_01_WHATSAPP') || envTrim('VITE_FOUNDER_01_WHATSAPP');
  const founder2WhatsappRaw =
    envTrim('FOUNDER_02_WHATSAPP') || envTrim('VITE_FOUNDER_02_WHATSAPP');
  const founder1PhoneRaw = envTrim('FOUNDER_01_PHONE') || envTrim('VITE_FOUNDER_01_PHONE');
  const founder2PhoneRaw = envTrim('FOUNDER_02_PHONE') || envTrim('VITE_FOUNDER_02_PHONE');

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
        whatsappUrl: normalizeWhatsAppUrl(founder2WhatsappRaw),
        telUrl: normalizeTelUrl(founder2PhoneRaw),
      },
    ],
  };
}

export function getIntegrationStatus() {
  const emailDelivery = getEmailDeliveryConfig();
  const contacts = getPublicContactConfig();

  return {
    aiConfigured: Boolean(envTrim('GEMINI_API_KEY')),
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
