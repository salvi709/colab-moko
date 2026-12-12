import { useEffect, useState } from 'react';

const WHATSAPP_DEFAULT_MESSAGE =
  "Hey Moko Studio! I'm interested in discussing a project. I'd like to know more about your services.";

export interface FounderContactOption {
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

export interface StudioContactConfig {
  email: string | null;
  founders: [FounderContactOption, FounderContactOption];
}

const DEFAULT_CONTACT_CONFIG: StudioContactConfig = {
  email: 'mokostudio123@gmail.com',
  founders: [
    {
      id: 'founder-01',
      shortLabel: 'Founder 01',
      name: 'Prajwal Khandve',
      role: 'Brand & Graphic Systems',
      whatsappLabel: 'WhatsApp — Founder 01',
      callLabel: 'Call — Founder 01',
      displayNumber: '+91 99226 62787',
      whatsappUrl: `https://wa.me/919922662787?text=${encodeURIComponent(WHATSAPP_DEFAULT_MESSAGE)}`,
      telUrl: 'tel:+919922662787',
    },
    {
      id: 'founder-02',
      shortLabel: 'Founder 02',
      name: 'Sarthak Salvi',
      role: 'Web Engineering & Motion',
      whatsappLabel: 'WhatsApp — Founder 02',
      callLabel: 'Call — Founder 02',
      displayNumber: '+91 95524 07124',
      whatsappUrl: `https://wa.me/919552407124?text=${encodeURIComponent(WHATSAPP_DEFAULT_MESSAGE)}`,
      telUrl: 'tel:+919552407124',
    },
  ],
};

function sanitizeWhatsAppHref(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^https:\/\/wa\.me\/[1-9]\d{6,14}(\?text=[^\s]*)?$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function sanitizeTelHref(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^tel:\+?[1-9]\d{6,14}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function deriveDisplayNumber(rawDisplay: unknown, telUrl: string | null, whatsappUrl: string | null): string | null {
  if (typeof rawDisplay === 'string' && rawDisplay.trim()) {
    return rawDisplay.trim();
  }
  const source = telUrl || whatsappUrl;
  if (!source) return null;
  const digits = source.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return digits ? `+${digits}` : null;
}

function sanitizePublicEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[^\s@<>"'\r\n]+@[^\s@<>"'\r\n]+\.[^\s@<>"'\r\n]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function parseContactConfig(raw: unknown): StudioContactConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_CONTACT_CONFIG;
  const obj = raw as { email?: unknown; founders?: unknown };
  const rawFounders = Array.isArray(obj.founders) ? obj.founders : [];

  const mapFounder = (index: 0 | 1): FounderContactOption => {
    const fallback = DEFAULT_CONTACT_CONFIG.founders[index];
    const item = rawFounders[index];
    if (!item || typeof item !== 'object') return fallback;
    const record = item as Record<string, unknown>;
    const whatsappUrl = sanitizeWhatsAppHref(record.whatsappUrl) ?? fallback.whatsappUrl;
    const telUrl = sanitizeTelHref(record.telUrl) ?? fallback.telUrl;
    return {
      ...fallback,
      displayNumber:
        deriveDisplayNumber(record.displayNumber, telUrl, whatsappUrl) ?? fallback.displayNumber,
      whatsappUrl,
      telUrl,
    };
  };

  return {
    email: sanitizePublicEmail(obj.email) ?? DEFAULT_CONTACT_CONFIG.email,
    founders: [mapFounder(0), mapFounder(1)],
  };
}

let cachedConfig: StudioContactConfig | null = null;
let inflightRequest: Promise<StudioContactConfig> | null = null;

async function fetchStudioContactConfig(): Promise<StudioContactConfig> {
  if (cachedConfig) return cachedConfig;
  if (!inflightRequest) {
    inflightRequest = fetch('/api/contact-config', {
      headers: { Accept: 'application/json' },
    })
      .then(async (res) => {
        if (!res.ok) return DEFAULT_CONTACT_CONFIG;
        const json = (await res.json().catch(() => null)) as unknown;
        const parsed = parseContactConfig(json);
        cachedConfig = parsed;
        return parsed;
      })
      .catch(() => DEFAULT_CONTACT_CONFIG)
      .finally(() => {
        inflightRequest = null;
      });
  }
  return inflightRequest;
}

export function useStudioContactConfig(): StudioContactConfig {
  const [config, setConfig] = useState<StudioContactConfig>(
    () => cachedConfig ?? DEFAULT_CONTACT_CONFIG
  );

  useEffect(() => {
    let active = true;
    void fetchStudioContactConfig().then((resolved) => {
      if (active) setConfig(resolved);
    });
    return () => {
      active = false;
    };
  }, []);

  return config;
}
