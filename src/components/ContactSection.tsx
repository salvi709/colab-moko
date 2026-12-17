import {
  useState,
  useEffect,
  useRef,
  useId,
  useCallback,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  Check,
  ArrowRight,
  RotateCcw,
  ChevronDown,
  Loader2,
  Sparkles,
  AlertCircle,
  Phone,
  Mail,
} from 'lucide-react';
import { Magnetic } from './Magnetic';
import { FloatingStudioMarker } from './StudioMotionPrimitives';
import { gsap } from '../lib/gsap';
import { useStudioContactConfig } from '../lib/contactConfig';

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.5 11.7a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1.3-4.5a8.5 8.5 0 1 1 15.7-4.3Z" />
      <path d="M9.3 8.8c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.5 1.1 2.7c.1.2 1.8 2.8 4.4 3.8 2.2.9 2.6.7 3.1.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.5-.3l-1.5-.7c-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.5-.6c.1-.1.2-.3.2-.4 0-.1 0-.3-.1-.4l-.6-1.6Z" />
    </svg>
  );
}

function createClientInquiryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `moko_${crypto.randomUUID()}`;
  }
  return `moko_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

interface ContactSectionProps {
  preselectedDiscipline?: string | null;
  openComposerSignal?: number;
}

type EnhancementOutcome = 'ENHANCED' | 'NEEDS_CLARIFICATION' | 'SAFETY_BLOCK' | 'NOOP';

interface EnhancementResult {
  outcome: EnhancementOutcome;
  enhancedDescription: string;
  clarificationMessage: string;
  category: string;
  reason: string;
}

interface DeliveryChannelsStatus {
  sheets: 'succeeded' | 'failed';
  email: 'succeeded' | 'failed';
}

const ENHANCE_TYPING_DEBOUNCE_MS = 950;
const ENHANCE_SERVICE_DEBOUNCE_MS = 260;

function isIncrementalEditOfGenerated(nextText: string, generatedText: string): boolean {
  const next = nextText.trim();
  const gen = generatedText.trim();
  if (!next || !gen) return false;
  if (next === gen) return false;

  const lowerNext = next.toLowerCase();
  const lowerGen = gen.toLowerCase();

  if (lowerNext.length >= 12) {
    for (let i = 0; i <= lowerNext.length - 12; i += 6) {
      if (lowerGen.includes(lowerNext.slice(i, i + 12))) {
        return true;
      }
    }
    if (lowerGen.includes(lowerNext.slice(-12))) {
      return true;
    }
  }

  const genWords = new Set(lowerGen.match(/[a-z]{3,}/g) ?? []);
  const nextWords = lowerNext.match(/[a-z]{3,}/g) ?? [];
  if (nextWords.length >= 3 && genWords.size > 0) {
    const shared = nextWords.filter((w) => genWords.has(w)).length;
    if (shared / nextWords.length >= 0.45) {
      return true;
    }
  }

  return false;
}

interface InquiryOptionItem {
  value: string;
  label: string;
  description: string;
}

const INQUIRY_OPTION_ITEMS: InquiryOptionItem[] = [
  {
    value: 'Website Development',
    label: 'Website Development',
    description: 'Custom sites, React apps & interactive motion',
  },
  {
    value: 'UI/UX Design',
    label: 'UI/UX Design',
    description: 'Product interfaces, design systems & prototypes',
  },
  {
    value: 'Branding & Graphic Design',
    label: 'Branding & Graphic Design',
    description: 'Visual identity, wordmarks, editorial print & campaign assets',
  },
  {
    value: 'Video Editing & Motion Graphics',
    label: 'Video Editing & Motion Graphics',
    description: 'Kinetic films, reels, pacing & post-production',
  },
  {
    value: 'Creative Direction',
    label: 'Creative Direction',
    description: 'Concept art direction, visual strategy & launch stewardship',
  },
  {
    value: 'Multiple Services',
    label: 'Multiple Services',
    description: 'End-to-end web, brand, motion & design collaboration',
  },
  {
    value: 'Other',
    label: 'Other',
    description: 'Custom creative scope or studio partnership inquiry',
  },
];

const DISCIPLINE_NORMALIZATION_MAP: Record<string, string> = {
  'Web Development': 'Website Development',
  'Website Development': 'Website Development',
  'UI/UX Design': 'UI/UX Design',
  Branding: 'Branding & Graphic Design',
  'Graphic Design': 'Branding & Graphic Design',
  'Branding & Graphic Design': 'Branding & Graphic Design',
  'Video Editing': 'Video Editing & Motion Graphics',
  'Video Editing & Motion Graphics': 'Video Editing & Motion Graphics',
  'Creative Direction': 'Creative Direction',
  'Full Studio Collaboration': 'Multiple Services',
  'Multiple Services': 'Multiple Services',
  Other: 'Other',
};

function normalizePreselectedService(discipline?: string | null): string {
  if (!discipline) return '';
  return DISCIPLINE_NORMALIZATION_MAP[discipline] ?? '';
}

const STUDIO_COMMITMENTS = [
  {
    index: '01',
    title: 'Direct Co-Founder Review',
    detail: 'Every brief is read personally by Prajwal & Sarthak—never routed through account layers.',
    accent: 'text-[#E11D48]',
  },
  {
    index: '02',
    title: '48-Hour Response Window',
    detail: 'Expect a thoughtful reply within two business days with clear next steps.',
    accent: 'text-[#5EEAD4]',
  },
  {
    index: '03',
    title: 'Tailored Scope & Timeline',
    detail: 'Receive transparent deliverables and milestones shaped around your goals.',
    accent: 'text-[#E11D48]',
  },
] as const;

const CLIENT_REQUEST_TIMEOUT_MS = 25_000;

interface InquiryTypeSelectProps {
  values: string[];
  disabled?: boolean;
  onChange: (values: string[]) => void;
}

function InquiryTypeSelect({ values, disabled = false, onChange }: InquiryTypeSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(() => {
    const first = values[0];
    const idx = first ? INQUIRY_OPTION_ITEMS.findIndex((opt) => opt.value === first) : -1;
    return idx >= 0 ? idx : 0;
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const labelId = useId();

  useEffect(() => {
    const first = values[0];
    if (!first) return;
    const idx = INQUIRY_OPTION_ITEMS.findIndex((opt) => opt.value === first);
    if (idx >= 0) {
      setHighlightedIndex(idx);
    }
  }, [values]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const toggleSelection = (optionValue: string) => {
    if (values.includes(optionValue)) {
      onChange(values.filter((v) => v !== optionValue));
    } else {
      onChange([...values, optionValue]);
    }
  };

  const displayLabel =
    values.length === 0
      ? 'Select one or more services'
      : values.join(', ');

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setHighlightedIndex((prev) =>
        event.key === 'ArrowDown'
          ? (prev + 1) % INQUIRY_OPTION_ITEMS.length
          : (prev - 1 + INQUIRY_OPTION_ITEMS.length) % INQUIRY_OPTION_ITEMS.length
      );
    } else if (event.key === 'Home' && isOpen) {
      event.preventDefault();
      setHighlightedIndex(0);
    } else if (event.key === 'End' && isOpen) {
      event.preventDefault();
      setHighlightedIndex(INQUIRY_OPTION_ITEMS.length - 1);
    } else if ((event.key === 'Enter' || event.key === ' ') && isOpen) {
      event.preventDefault();
      const chosen = INQUIRY_OPTION_ITEMS[highlightedIndex];
      if (chosen) toggleSelection(chosen.value);
    } else if (event.key === 'Tab' && isOpen) {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span id={labelId} className="font-mono text-mono-sm text-[#111111] uppercase">
          Services required *
        </span>
        {values.length > 0 && (
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#0F766E]">
            {values.length} selected
          </span>
        )}
      </div>

      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-labelledby={labelId}
        aria-required="true"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full min-h-[48px] rounded-2xl px-4 py-3 text-left flex items-center justify-between gap-3 border font-body text-[16px] sm:text-body-md transition-all cursor-pointer touch-manipulation disabled:opacity-60 disabled:cursor-not-allowed ${
          isOpen
            ? 'bg-white border-[#E11D48] ring-4 ring-[#E11D48]/12 text-[#111111]'
            : 'bg-[#FAFAF9] border-[#111111]/12 [@media(hover:hover)]:hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12'
        }`}
      >
        <span className={`truncate ${values.length > 0 ? 'text-[#111111]' : 'text-[#737373]/80'}`}>
          {displayLabel}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#737373] transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#E11D48]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-multiselectable="true"
          aria-labelledby={labelId}
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-[min(360px,52dvh)] overflow-y-auto overscroll-contain rounded-[24px] bg-white/95 backdrop-blur-xl border border-[#111111]/10 shadow-[0_24px_48px_-14px_rgba(17,17,17,0.22)] p-2 flex flex-col gap-1"
        >
          {INQUIRY_OPTION_ITEMS.map((option, index) => {
            const isSelected = values.includes(option.value);
            const isHighlighted = index === highlightedIndex;

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => toggleSelection(option.value)}
                className={`w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 transition-all duration-150 touch-manipulation cursor-pointer ${
                  isSelected
                    ? 'bg-[#111111] text-[#FAFAF9] shadow-xs'
                    : isHighlighted
                      ? 'bg-[#FFF1F2] text-[#111111]'
                      : 'text-[#111111] [@media(hover:hover)]:hover:bg-[#FAFAF9]'
                }`}
              >
                <div className="min-w-0 flex flex-col">
                  <span className="font-body text-sm font-medium leading-snug">
                    {option.label}
                  </span>
                  <span
                    className={`font-body text-[11.5px] leading-snug truncate ${
                      isSelected ? 'text-[#D4D4D0]' : 'text-[#737373]'
                    }`}
                  >
                    {option.description}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-[#E11D48] border-[#E11D48] text-white'
                      : 'border-[#111111]/25 bg-white'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3" />}
                </span>
              </button>
            );
          })}
          <div className="sticky bottom-0 mt-1 pt-1.5 pb-0.5 px-1.5 bg-white/95 border-t border-[#111111]/[0.06] flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#737373]">
              Select one or more
            </span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#111111] text-[#FAFAF9] [@media(hover:hover)]:hover:bg-[#E11D48] font-label text-[11px] uppercase tracking-wider transition-colors touch-manipulation cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function validateOptionalPhoneInput(rawPhone: string): string | null {
  const cleaned = rawPhone.trim();
  if (!cleaned) {
    return null;
  }
  if (!/^[+\d\s().-]+$/.test(cleaned)) {
    return 'Please enter a valid phone number using digits and standard symbols.';
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 16) {
    return 'If provided, please enter a complete phone number (7 to 16 digits).';
  }
  return null;
}

export function ContactSection({
  preselectedDiscipline,
  openComposerSignal = 0,
}: ContactSectionProps) {
  const contactConfig = useStudioContactConfig();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [budget, setBudget] = useState('');
  const [timeline, setTimeline] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState('');
  const [retryableError, setRetryableError] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryChannelsStatus | null>(null);
  const [phase, setPhase] = useState<'idle' | 'submitting'>('idle');
  const [enhancePhase, setEnhancePhase] = useState<'idle' | 'enhancing'>('idle');
  const [enhanceStatusMessage, setEnhanceStatusMessage] = useState<string>('');
  const [enhanceStatusTone, setEnhanceStatusTone] = useState<'neutral' | 'ready' | 'warn'>('neutral');
  const [enhanceQuotaExhausted, setEnhanceQuotaExhausted] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<{
    inquiryId: string;
    fullName: string;
    email: string;
    category: string;
    phone: string;
    budget: string;
    timeline: string;
    message: string;
  } | null>(null);

  const pendingInquiryIdRef = useRef<string | null>(null);
  const inFlightSubmitRef = useRef(false);
  const messageRef = useRef('');
  const selectedServicesRef = useRef<string[]>([]);
  const originalInputRef = useRef('');
  const lastGeneratedTextRef = useRef<string | null>(null);
  const manualEditLockRef = useRef(false);
  const enhanceCooldownUntilRef = useRef(0);
  const debounceTimerRef = useRef<number | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const resultCacheRef = useRef<Map<string, EnhancementResult>>(new Map());
  const inFlightRequestKeyRef = useRef<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const formCardRef = useRef<HTMLDivElement>(null);

  const clearPendingInquiryId = () => {
    pendingInquiryIdRef.current = null;
  };

  const cancelPendingEnhancement = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    inFlightRequestKeyRef.current = null;
    requestSeqRef.current += 1;
    setEnhancePhase('idle');
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          leftColRef.current,
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          formCardRef.current,
          { y: 42, scale: 0.98, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: formCardRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          leftColRef.current,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 84%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          formCardRef.current,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.68,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: formCardRef.current,
              start: 'top 86%',
              once: true,
            },
          }
        );
      }, section);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  const applyEnhancementResult = useCallback(
    (
      result: EnhancementResult,
      sentSource: string,
      sentServicesKey: string
    ) => {
      if (manualEditLockRef.current) return;
      if (selectedServicesRef.current.join(', ') !== sentServicesKey) return;

      const currentTrimmed = messageRef.current.trim();
      const canUpdateTextarea =
        sentSource === ''
          ? currentTrimmed === '' || messageRef.current === lastGeneratedTextRef.current
          : currentTrimmed === sentSource || messageRef.current === lastGeneratedTextRef.current;

      if (!canUpdateTextarea) return;

      if (result.outcome === 'ENHANCED' && result.enhancedDescription) {
        lastGeneratedTextRef.current = result.enhancedDescription;
        messageRef.current = result.enhancedDescription;
        setMessage(result.enhancedDescription);
        clearPendingInquiryId();
        setEnhanceStatusMessage('Refined with AI — feel free to edit anything above.');
        setEnhanceStatusTone('ready');
      } else if (result.outcome === 'NEEDS_CLARIFICATION' && result.clarificationMessage) {
        setEnhanceStatusMessage(result.clarificationMessage);
        setEnhanceStatusTone('neutral');
      } else if (result.outcome === 'SAFETY_BLOCK' && result.clarificationMessage) {
        setEnhanceStatusMessage(result.clarificationMessage);
        setEnhanceStatusTone('warn');
      }
    },
    []
  );

  const scheduleEnhancement = useCallback(
    (targetServices: string[], sourceText: string, delayMs: number) => {
      cancelPendingEnhancement();

      if (manualEditLockRef.current || inFlightSubmitRef.current) {
        return;
      }

      if (Date.now() < enhanceCooldownUntilRef.current) {
        return;
      }
      if (enhanceQuotaExhausted) {
        setEnhanceQuotaExhausted(false);
      }

      const targetServiceStr = targetServices.join(', ');
      const trimmedSource = sourceText.trim();
      if (!trimmedSource && !targetServiceStr) {
        setEnhanceStatusMessage('');
        setEnhanceStatusTone('neutral');
        return;
      }

      const cacheKey = `${targetServiceStr}::${trimmedSource}`;
      const cached = resultCacheRef.current.get(cacheKey);
      if (cached) {
        applyEnhancementResult(cached, trimmedSource, targetServiceStr);
        return;
      }

      const scheduledSeq = requestSeqRef.current;

      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;

        if (
          scheduledSeq !== requestSeqRef.current ||
          manualEditLockRef.current ||
          Date.now() < enhanceCooldownUntilRef.current ||
          inFlightSubmitRef.current
        ) {
          return;
        }

        if (
          originalInputRef.current.trim() !== trimmedSource ||
          selectedServicesRef.current.join(', ') !== targetServiceStr
        ) {
          return;
        }

        if (inFlightRequestKeyRef.current === cacheKey) {
          return;
        }

        const controller = new AbortController();
        abortControllerRef.current = controller;
        inFlightRequestKeyRef.current = cacheKey;
        const activeSeq = ++requestSeqRef.current;
        setEnhancePhase('enhancing');
        setEnhanceStatusMessage('');

        const timeoutId = window.setTimeout(() => controller.abort(), CLIENT_REQUEST_TIMEOUT_MS);

        void (async () => {
          try {
            // Send only selected service(s) and inquiry draft (never personal contact details)
            const res = await fetch('/api/inquiries/validate', {
              method: 'POST',
              credentials: 'same-origin',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              signal: controller.signal,
              body: JSON.stringify({
                selectedServices: targetServices,
                inquiryType: targetServiceStr || undefined,
                message: trimmedSource,
              }),
            });

            if (activeSeq !== requestSeqRef.current || controller.signal.aborted) {
              return;
            }

            const contentType = res.headers.get('content-type') || '';
            const rawText = await res.text();
            const looksLikeHtml =
              contentType.includes('text/html') || /^\s*(?:<!doctype|<html)\b/i.test(rawText);

            let data: {
              ok?: boolean;
              enhancement?: EnhancementResult;
              error?: string;
              retryable?: boolean;
              quotaExhausted?: boolean;
              aiUnavailable?: boolean;
            } | null = null;

            if (rawText && !looksLikeHtml) {
              try {
                data = JSON.parse(rawText) as {
                  ok?: boolean;
                  enhancement?: EnhancementResult;
                  error?: string;
                  retryable?: boolean;
                  quotaExhausted?: boolean;
                  aiUnavailable?: boolean;
                } | null;
              } catch {
                data = null;
              }
            }

            if (res.redirected || looksLikeHtml || !data) {
              setEnhanceStatusMessage(
                'AI writing assistance is temporarily unavailable—your description is preserved and ready to send.'
              );
              setEnhanceStatusTone('neutral');
              return;
            }

            if (!res.ok || !data.ok || !data.enhancement) {
              if (data.quotaExhausted || res.status === 429) {
                enhanceCooldownUntilRef.current = Date.now() + 25_000;
                setEnhanceQuotaExhausted(true);
              } else if (data.aiUnavailable && data.retryable === false) {
                enhanceCooldownUntilRef.current = Date.now() + 60_000;
              }
              setEnhanceStatusMessage(
                data.error ||
                  'AI writing assistance is unavailable right now—your description is preserved and ready to send.'
              );
              setEnhanceStatusTone('neutral');
              return;
            }

            setEnhanceQuotaExhausted(false);
            enhanceCooldownUntilRef.current = 0;
            resultCacheRef.current.set(cacheKey, data.enhancement);
            applyEnhancementResult(data.enhancement, trimmedSource, targetServiceStr);
          } catch (err) {
            if (activeSeq !== requestSeqRef.current || controller.signal.aborted) {
              return;
            }
            const isTimeout = err instanceof Error && err.name === 'AbortError';
            setEnhanceStatusMessage(
              isTimeout
                ? 'AI writing assistance timed out—your description is preserved and ready to send.'
                : 'AI writing assistance is unavailable right now—your description is preserved and ready to send.'
            );
            setEnhanceStatusTone('neutral');
          } finally {
            window.clearTimeout(timeoutId);
            if (abortControllerRef.current === controller) {
              abortControllerRef.current = null;
            }
            if (inFlightRequestKeyRef.current === cacheKey) {
              inFlightRequestKeyRef.current = null;
            }
            if (activeSeq === requestSeqRef.current) {
              setEnhancePhase('idle');
            }
          }
        })();
      }, delayMs);
    },
    [applyEnhancementResult, cancelPendingEnhancement, enhanceQuotaExhausted]
  );

  const handleServicesChange = useCallback(
    (nextServices: string[]) => {
      setSelectedServices(nextServices);
      selectedServicesRef.current = nextServices;
      clearPendingInquiryId();
      if (error) setError('');
      setDeliveryStatus(null);

      // Respect manual edits the visitor already made to an AI-generated description
      if (manualEditLockRef.current) {
        return;
      }

      scheduleEnhancement(nextServices, originalInputRef.current, ENHANCE_SERVICE_DEBOUNCE_MS);
    },
    [error, scheduleEnhancement]
  );

  const handleMessageChange = useCallback(
    (nextValue: string) => {
      setMessage(nextValue);
      messageRef.current = nextValue;
      clearPendingInquiryId();
      if (error) setError('');
      setDeliveryStatus(null);

      if (nextValue.trim() === '') {
        lastGeneratedTextRef.current = null;
        manualEditLockRef.current = false;
        originalInputRef.current = '';
        setEnhanceStatusMessage('');
        setEnhanceStatusTone('neutral');
        cancelPendingEnhancement();
        return;
      }

      if (lastGeneratedTextRef.current !== null) {
        if (nextValue === lastGeneratedTextRef.current) {
          return;
        }
        if (isIncrementalEditOfGenerated(nextValue, lastGeneratedTextRef.current)) {
          // Visitor manually edited the AI-generated text: lock auto-enhancement so edits are never overwritten
          manualEditLockRef.current = true;
          originalInputRef.current = nextValue;
          setEnhanceStatusMessage('');
          setEnhanceStatusTone('neutral');
          cancelPendingEnhancement();
          return;
        }
        // Visitor replaced the generated text wholesale with their own new draft
        lastGeneratedTextRef.current = null;
        manualEditLockRef.current = false;
      }

      originalInputRef.current = nextValue;
      setEnhanceStatusMessage('');
      setEnhanceStatusTone('neutral');
      scheduleEnhancement(selectedServicesRef.current, nextValue, ENHANCE_TYPING_DEBOUNCE_MS);
    },
    [cancelPendingEnhancement, error, scheduleEnhancement]
  );

  useEffect(() => {
    const normalized = normalizePreselectedService(preselectedDiscipline);
    if (normalized) {
      const nextServices = [normalized];
      setSelectedServices(nextServices);
      selectedServicesRef.current = nextServices;
      setSubmittedRecord(null);
      setDeliveryStatus(null);
      clearPendingInquiryId();
      if (!manualEditLockRef.current && messageRef.current.trim() === '') {
        scheduleEnhancement(nextServices, '', ENHANCE_SERVICE_DEBOUNCE_MS);
      }
    }
  }, [preselectedDiscipline, scheduleEnhancement]);

  useEffect(() => {
    if (openComposerSignal > 0) {
      setSubmittedRecord(null);
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 320);
      return () => window.clearTimeout(timer);
    }
  }, [openComposerSignal]);

  const isBusy = phase !== 'idle';
  const isEnhancing = enhancePhase === 'enhancing';

  const runUnifiedSubmit = async () => {
    if (inFlightSubmitRef.current) return;

    cancelPendingEnhancement();
    setError('');
    setRetryableError(false);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedBudget = budget.trim();
    const trimmedTimeline = timeline.trim();
    const trimmedMessage = message.trim();
    const servicesToSubmit = [...selectedServices];
    const servicesDisplay = servicesToSubmit.join(', ');

    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      nameInputRef.current?.focus();
      return;
    }

    const emailRegex = /^[^\s@<>"'\r\n]+@[^\s@<>"'\r\n]+\.[^\s@<>"'\r\n]{2,}$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Please provide a valid email address.');
      emailInputRef.current?.focus();
      return;
    }

    const phoneError = validateOptionalPhoneInput(trimmedPhone);
    if (phoneError) {
      setError(phoneError);
      return;
    }

    if (servicesToSubmit.length === 0) {
      setError('Please select at least one service you are interested in.');
      return;
    }

    if (trimmedMessage.length < 2) {
      setError('Please share details about your project or inquiry.');
      messageInputRef.current?.focus();
      return;
    }

    // Reuse the same inquiryId across retries so completed Sheets rows or emails are never duplicated
    const inquiryId = pendingInquiryIdRef.current ?? createClientInquiryId();
    pendingInquiryIdRef.current = inquiryId;

    inFlightSubmitRef.current = true;
    setPhase('submitting');

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), CLIENT_REQUEST_TIMEOUT_MS);

    try {
      const submitRes = await fetch('/api/inquiries', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          inquiryId,
          fullName: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          inquiryType: servicesDisplay,
          selectedServices: servicesToSubmit,
          budget: trimmedBudget,
          timeline: trimmedTimeline,
          message: trimmedMessage,
          website,
        }),
      });

      interface InquirySubmitResponse {
        ok?: boolean;
        saved?: boolean;
        delivered?: boolean;
        partialSuccess?: boolean;
        inquiryId?: string;
        delivery?: DeliveryChannelsStatus;
        error?: string;
        retryable?: boolean;
      }

      const contentType = submitRes.headers.get('content-type') || '';
      const rawText = await submitRes.text();
      const looksLikeHtml =
        contentType.includes('text/html') || /^\s*(?:<!doctype|<html)\b/i.test(rawText);

      let submitData: InquirySubmitResponse | null = null;
      if (rawText && !looksLikeHtml) {
        try {
          submitData = JSON.parse(rawText) as InquirySubmitResponse | null;
        } catch {
          submitData = null;
        }
      }

      if (submitData?.inquiryId) {
        pendingInquiryIdRef.current = submitData.inquiryId;
      }
      if (submitData?.delivery) {
        setDeliveryStatus(submitData.delivery);
      }

      const sheetsConfirmed = submitData?.delivery
        ? submitData.delivery.sheets === 'succeeded'
        : Boolean(submitData?.saved);
      const emailConfirmed = submitData?.delivery
        ? submitData.delivery.email === 'succeeded'
        : Boolean(submitData?.delivered);

      const fullyConfirmed = Boolean(
        submitRes.ok && submitData?.ok && sheetsConfirmed && emailConfirmed
      );

      if (!fullyConfirmed) {
        if (submitRes.redirected || looksLikeHtml || (submitRes.ok && !submitData)) {
          setError(
            'Your browser session or server preview intercepted this request before it reached the studio server. Please refresh the page and click Retry—your details are preserved.'
          );
          setRetryableError(true);
        } else {
          const fallbackMessage =
            submitRes.status >= 502 && submitRes.status <= 504
              ? 'The studio server could not complete full delivery right now. Your details are preserved—please click Retry in a moment.'
              : `Unable to complete your inquiry (error ${submitRes.status}). Your details are preserved—please try again or contact a founder directly.`;
          setError(submitData?.error || fallbackMessage);
          setRetryableError(submitData?.retryable ?? submitRes.status >= 500);
        }
        return;
      }

      const resolvedId = submitData?.inquiryId || inquiryId;
      clearPendingInquiryId();
      setDeliveryStatus(null);
      setSubmittedRecord({
        inquiryId: resolvedId,
        fullName: trimmedName,
        email: trimmedEmail,
        category: servicesDisplay || 'Studio Inquiry',
        phone: trimmedPhone,
        budget: trimmedBudget,
        timeline: trimmedTimeline,
        message: trimmedMessage,
      });

      // Clear form inputs only after both Google Sheets and Email are confirmed
      setFullName('');
      setEmail('');
      setPhone('');
      setSelectedServices([]);
      selectedServicesRef.current = [];
      setBudget('');
      setTimeline('');
      setMessage('');
      messageRef.current = '';
      originalInputRef.current = '';
      lastGeneratedTextRef.current = null;
      manualEditLockRef.current = false;
      setWebsite('');
      setEnhanceStatusMessage('');
      setEnhanceStatusTone('neutral');
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      setError(
        isTimeout
          ? 'The request took longer than expected while saving or sending your inquiry. Your details are preserved—please click Retry.'
          : 'A network issue interrupted your submission. Your details are preserved—please click Retry to finish sending.'
      );
      setRetryableError(true);
    } finally {
      window.clearTimeout(timeoutId);
      inFlightSubmitRef.current = false;
      setPhase('idle');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isBusy || inFlightSubmitRef.current) return;
    void runUnifiedSubmit();
  };

  const handleReset = () => {
    cancelPendingEnhancement();
    clearPendingInquiryId();
    setSubmittedRecord(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setSelectedServices([]);
    selectedServicesRef.current = [];
    setBudget('');
    setTimeline('');
    setMessage('');
    messageRef.current = '';
    originalInputRef.current = '';
    lastGeneratedTextRef.current = null;
    manualEditLockRef.current = false;
    enhanceCooldownUntilRef.current = 0;
    setEnhanceQuotaExhausted(false);
    setWebsite('');
    setError('');
    setRetryableError(false);
    setDeliveryStatus(null);
    setEnhanceStatusMessage('');
    setEnhanceStatusTone('neutral');
    setEnhancePhase('idle');
    setPhase('idle');
  };

  return (
    <section
      ref={sectionRef}
      id="contact"
      data-surface-tone="dark"
      className="relative overflow-x-clip bg-[#111111] text-[#FAFAF9] py-16 sm:py-24 lg:py-section-gap-lg"
    >
      {/* Ambient studio lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full bg-[radial-gradient(circle,rgba(225,29,72,0.14)_0%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 w-[440px] h-[440px] rounded-full bg-[radial-gradient(circle,rgba(15,118,110,0.15)_0%,transparent_70%)]"
      />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-unit-lg lg:px-unit-2xl">
        <div className="grid grid-cols-12 gap-8 sm:gap-10 lg:gap-unit-xl items-start">
          {/* Left column: Moko Studio editorial headline & direct details */}
          <div ref={leftColRef} className="col-span-12 lg:col-span-6 flex flex-col gap-6 sm:gap-unit-lg">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-mono-sm text-[#E11D48] uppercase">
                [09 — LET&apos;S CREATE SOMETHING]
              </span>
              <FloatingStudioMarker
                label="Commissions"
                tone="dark"
                variant="circle"
                className="hidden sm:inline-flex"
              />
            </div>

            <h2 className="font-display text-display-lg-mobile md:text-display-lg text-[#FAFAF9] tracking-tight text-balance">
              Let&apos;s build something{' '}
              <span
                style={{ fontFamily: 'var(--font-editorial-serif)' }}
                className="italic font-semibold text-[#E11D48] text-[1.06em]"
              >
                uncommon.
              </span>
            </h2>

            <p className="font-body text-body-lg text-[#D4D4D0] max-w-prose text-pretty">
              Available for select commissions across web, brand, UI/UX, graphic design, and motion. Share what you are looking to create—a brief outline is all we need to begin.
            </p>

            {/* Studio commitment highlights */}
            <div className="grid grid-cols-1 gap-3 pt-2">
              {STUDIO_COMMITMENTS.map((item) => (
                <div
                  key={item.index}
                  className="flex items-start gap-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] px-4 py-3.5"
                >
                  <span className={`font-mono text-xs pt-0.5 tabular-nums ${item.accent}`}>
                    {item.index}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-headline text-sm font-semibold text-[#FAFAF9]">
                      {item.title}
                    </span>
                    <span className="font-body text-xs text-[#A3A3A0] leading-relaxed">
                      {item.detail}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3.5 pt-4 border-t border-white/12">
              {contactConfig.email && (
                <a
                  href={`mailto:${contactConfig.email}`}
                  className="group min-h-[44px] rounded-2xl bg-white/[0.04] [@media(hover:hover)]:hover:bg-white/[0.075] border border-white/10 [@media(hover:hover)]:hover:border-[#E11D48]/40 px-4 py-3.5 sm:px-5 sm:py-4 transition-all duration-200 flex items-center justify-between gap-3 touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E11D48]"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="font-mono text-mono-sm text-[#E11D48] uppercase">
                      DIRECT ENQUIRY
                    </span>
                    <span className="font-headline text-sm sm:text-title-md text-[#FAFAF9] break-words [@media(hover:hover)]:group-hover:text-white">
                      {contactConfig.email}
                    </span>
                  </div>
                  <Mail
                    className="w-4 h-4 shrink-0 text-[#E11D48]/80 transition-transform duration-200 [@media(hover:hover)]:group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              )}

              {/* Direct Founder WhatsApp & Call Channels (never displays placeholder numbers) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {contactConfig.founders.map((founder, idx) => {
                  const accentText = idx === 0 ? 'text-[#E11D48]' : 'text-[#5EEAD4]';
                  const accentHoverBorder =
                    idx === 0
                      ? '[@media(hover:hover)]:hover:border-[#E11D48]/45'
                      : '[@media(hover:hover)]:hover:border-[#5EEAD4]/45';
                  const accentFocus =
                    idx === 0
                      ? 'focus-visible:outline-[#E11D48]'
                      : 'focus-visible:outline-[#5EEAD4]';

                  return (
                    <div
                      key={founder.id}
                      className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 flex flex-col gap-3"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className={`font-mono text-[11px] uppercase tracking-[0.12em] ${accentText}`}>
                          {founder.shortLabel}
                        </span>
                        <span className="font-headline text-sm font-semibold text-[#FAFAF9]">
                          {founder.name}
                        </span>
                      </div>

                      <div className="flex flex-col gap-2">
                        {founder.whatsappUrl ? (
                          <a
                            href={founder.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${founder.whatsappLabel} — ${founder.name}${founder.displayNumber ? ` (${founder.displayNumber})` : ''}`}
                            className={`min-h-[44px] w-full rounded-xl bg-white/[0.05] [@media(hover:hover)]:hover:bg-white/[0.11] border border-white/10 ${accentHoverBorder} px-3.5 py-2.5 flex flex-wrap min-[360px]:flex-nowrap items-center justify-between gap-x-2 gap-y-1 text-[#FAFAF9] font-body text-xs sm:text-[13px] font-medium transition-colors duration-200 touch-manipulation focus-visible:outline focus-visible:outline-2 ${accentFocus}`}
                          >
                            <span className="inline-flex items-center gap-2.5 min-w-0">
                              <WhatsAppIcon className={`w-4 h-4 shrink-0 ${accentText}`} />
                              <span className="truncate">{founder.whatsappLabel}</span>
                            </span>
                            {founder.displayNumber && (
                              <span className="font-mono text-[10.5px] tracking-wide text-[#D4D4D0] tabular-nums shrink-0">
                                {founder.displayNumber}
                              </span>
                            )}
                          </a>
                        ) : (
                          <span
                            role="link"
                            aria-disabled="true"
                            aria-label={`${founder.whatsappLabel} — number not configured yet`}
                            className="min-h-[44px] w-full rounded-xl bg-white/[0.02] border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[#A3A3A0]/70 font-body text-xs sm:text-[13px] select-none cursor-not-allowed"
                          >
                            <span className="inline-flex items-center gap-2.5 min-w-0">
                              <WhatsAppIcon className="w-4 h-4 shrink-0 opacity-60" />
                              <span className="truncate">{founder.whatsappLabel}</span>
                            </span>
                            <span className="font-mono text-[10px] uppercase tracking-wider shrink-0 opacity-70">
                              Soon
                            </span>
                          </span>
                        )}

                        {founder.telUrl ? (
                          <a
                            href={founder.telUrl}
                            aria-label={`${founder.callLabel} — ${founder.name}${founder.displayNumber ? ` (${founder.displayNumber})` : ''}`}
                            className={`min-h-[44px] w-full rounded-xl bg-white/[0.05] [@media(hover:hover)]:hover:bg-white/[0.11] border border-white/10 ${accentHoverBorder} px-3.5 py-2.5 flex flex-wrap min-[360px]:flex-nowrap items-center justify-between gap-x-2 gap-y-1 text-[#FAFAF9] font-body text-xs sm:text-[13px] font-medium transition-colors duration-200 touch-manipulation focus-visible:outline focus-visible:outline-2 ${accentFocus}`}
                          >
                            <span className="inline-flex items-center gap-2.5 min-w-0">
                              <Phone className={`w-4 h-4 shrink-0 ${accentText}`} aria-hidden="true" />
                              <span className="truncate">{founder.callLabel}</span>
                            </span>
                            {founder.displayNumber && (
                              <span className="font-mono text-[10.5px] tracking-wide text-[#D4D4D0] tabular-nums shrink-0">
                                {founder.displayNumber}
                              </span>
                            )}
                          </a>
                        ) : (
                          <span
                            role="link"
                            aria-disabled="true"
                            aria-label={`${founder.callLabel} — number not configured yet`}
                            className="min-h-[44px] w-full rounded-xl bg-white/[0.02] border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[#A3A3A0]/70 font-body text-xs sm:text-[13px] select-none cursor-not-allowed"
                          >
                            <span className="inline-flex items-center gap-2.5 min-w-0">
                              <Phone className="w-4 h-4 shrink-0 opacity-60" aria-hidden="true" />
                              <span className="truncate">{founder.callLabel}</span>
                            </span>
                            <span className="font-mono text-[10px] uppercase tracking-wider shrink-0 opacity-70">
                              Soon
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column: Soft rounded light-surface card housing the inquiry form */}
          <div
            ref={formCardRef}
            className="col-span-12 lg:col-span-6 flex flex-col gap-unit-lg rounded-[24px] sm:rounded-[28px] bg-white text-[#111111] border border-white/80 p-5 sm:p-7 md:p-9 tactile-navy will-change-transform shadow-[0_32px_70px_-28px_rgba(0,0,0,0.6)]"
          >
            {submittedRecord ? (
              <div className="flex flex-col gap-unit-md py-unit-sm">
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#111111]/[0.08] pb-4">
                  <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                    INQUIRY RECEIVED
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#0F766E]/20 px-3 py-1 font-mono text-[11px] text-[#0F766E] uppercase">
                    <Check className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                    Delivered to Studio
                  </span>
                </div>

                <h3 className="font-headline text-headline-md text-[#111111]">
                  Your inquiry has been received! We&apos;ll get back to you soon.
                </h3>

                <p className="font-body text-body-md text-[#525252] text-pretty leading-relaxed">
                  Thank you, <span className="text-[#111111] font-semibold">{submittedRecord.fullName}</span>. Your{' '}
                  <span className="text-[#111111] font-semibold">
                    {submittedRecord.category}
                  </span>{' '}
                  brief has been saved and delivered directly to our studio inbox. Both co-founders review every inquiry and will reply to{' '}
                  <span className="text-[#111111] font-medium break-words">{submittedRecord.email}</span>
                  {submittedRecord.phone ? (
                    <>
                      {' '}or <span className="text-[#111111] font-medium tabular-nums">{submittedRecord.phone}</span>
                    </>
                  ) : null}
                  .
                </p>

                <div className="rounded-2xl bg-[#FAFAF9] border border-[#111111]/[0.08] p-4 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                      Submitted Brief Summary
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#737373] tabular-nums">
                      Ref: {submittedRecord.inquiryId.slice(0, 13)}
                    </span>
                  </div>
                  {(submittedRecord.budget || submittedRecord.timeline) && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-[#0F766E]">
                      {submittedRecord.budget && <span>Budget: {submittedRecord.budget}</span>}
                      {submittedRecord.timeline && <span>Timeline: {submittedRecord.timeline}</span>}
                    </div>
                  )}
                  <p className="font-body text-sm text-[#111111] line-clamp-3">
                    {submittedRecord.message}
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] w-full sm:w-auto px-6 py-3 bg-[#111111] text-[#FAFAF9] rounded-full font-label text-label-lg uppercase tracking-wider [@media(hover:hover)]:hover:bg-[#E11D48] [@media(hover:hover)]:hover:text-white transition-all duration-200 touch-manipulation cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Send another inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111111]/[0.08] pb-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                      PROJECT BRIEF
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F1] px-2.5 py-0.5 font-mono text-[10px] text-[#525252] uppercase tracking-wider">
                      <Sparkles className="w-2.5 h-2.5 text-[#E11D48]" aria-hidden="true" />
                      AI Writing Assist
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-[#737373] uppercase">
                    * Required
                  </span>
                </div>

                {/* Invisible honeypot field to deter automated form bots */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="moko-website-field">Website</label>
                  <input
                    id="moko-website-field"
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl p-4 bg-[#FFF1F2] text-[#9F1239] border border-[#E11D48]/25 font-body text-body-md flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E11D48]" aria-hidden="true" />
                        <span>{error}</span>
                      </div>
                      {retryableError && (
                        <button
                          type="button"
                          onClick={() => void runUnifiedSubmit()}
                          disabled={isBusy}
                          className="shrink-0 min-h-[44px] rounded-full bg-[#E11D48] px-4 py-2 text-xs font-label text-white [@media(hover:hover)]:hover:bg-[#111111] transition-colors touch-manipulation cursor-pointer"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                    {deliveryStatus && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-0 sm:pl-6 font-mono text-[10.5px] uppercase tracking-[0.08em]">
                        <span className={deliveryStatus.sheets === 'succeeded' ? 'text-[#0F766E]' : 'text-[#9F1239]'}>
                          Sheet Log: {deliveryStatus.sheets === 'succeeded' ? 'Saved' : 'Pending'}
                        </span>
                        <span className="text-[#111111]/25">•</span>
                        <span className={deliveryStatus.email === 'succeeded' ? 'text-[#0F766E]' : 'text-[#9F1239]'}>
                          Studio Email: {deliveryStatus.email === 'succeeded' ? 'Sent' : 'Pending'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Full name *
                    </span>
                    <input
                      ref={nameInputRef}
                      type="text"
                      value={fullName}
                      disabled={isBusy}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearPendingInquiryId();
                        if (error) setError('');
                      }}
                      placeholder="What should we call you?"
                      autoComplete="name"
                      required
                      aria-required="true"
                      className="w-full min-h-[48px] rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-[16px] sm:text-body-md transition-all [@media(hover:hover)]:hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 disabled:opacity-60"
                    />
                  </label>

                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Email address *
                    </span>
                    <input
                      ref={emailInputRef}
                      type="email"
                      value={email}
                      disabled={isBusy}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearPendingInquiryId();
                        if (error) setError('');
                      }}
                      placeholder="Where the reply should land"
                      autoComplete="email"
                      required
                      aria-required="true"
                      className="w-full min-h-[48px] rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-[16px] sm:text-body-md transition-all [@media(hover:hover)]:hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 disabled:opacity-60"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Phone number <span className="text-[#737373] normal-case">(optional)</span>
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      disabled={isBusy}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        clearPendingInquiryId();
                        if (error) setError('');
                      }}
                      placeholder="e.g. +91 98765 43210"
                      autoComplete="tel"
                      className="w-full min-h-[48px] rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-[16px] sm:text-body-md transition-all [@media(hover:hover)]:hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 disabled:opacity-60"
                    />
                  </label>

                  <InquiryTypeSelect
                    values={selectedServices}
                    disabled={isBusy}
                    onChange={handleServicesChange}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Estimated budget <span className="text-[#737373] normal-case">(optional)</span>
                    </span>
                    <input
                      type="text"
                      value={budget}
                      maxLength={80}
                      disabled={isBusy}
                      onChange={(e) => {
                        setBudget(e.target.value);
                        clearPendingInquiryId();
                        if (error) setError('');
                      }}
                      placeholder="Approximate range"
                      className="w-full min-h-[48px] rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-[16px] sm:text-body-md transition-all [@media(hover:hover)]:hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 disabled:opacity-60"
                    />
                  </label>

                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Project timeline <span className="text-[#737373] normal-case">(optional)</span>
                    </span>
                    <input
                      type="text"
                      value={timeline}
                      maxLength={80}
                      disabled={isBusy}
                      onChange={(e) => {
                        setTimeline(e.target.value);
                        clearPendingInquiryId();
                        if (error) setError('');
                      }}
                      placeholder="e.g. 4–6 weeks, Next month"
                      className="w-full min-h-[48px] rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-[16px] sm:text-body-md transition-all [@media(hover:hover)]:hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 disabled:opacity-60"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Project description *
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373] tabular-nums">
                      {message.length}/2500
                    </span>
                  </div>
                  <textarea
                    ref={messageInputRef}
                    rows={4}
                    maxLength={2500}
                    value={message}
                    disabled={isBusy}
                    onChange={(e) => handleMessageChange(e.target.value)}
                    placeholder="Share what you are building, your goals, and any key deliverables. A brief outline is completely fine."
                    required
                    aria-required="true"
                    className="w-full rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-[16px] sm:text-body-md transition-all [@media(hover:hover)]:hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 resize-y disabled:opacity-60"
                  />
                  <div
                    role="status"
                    aria-live="polite"
                    className="min-h-[20px] flex items-center gap-1.5 px-1 text-xs font-body text-[#525252]"
                  >
                    {isEnhancing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin text-[#E11D48]" aria-hidden="true" />
                        <span>AI is helping refine your description...</span>
                      </>
                    ) : enhanceStatusMessage ? (
                      <>
                        <Sparkles
                          className={`w-3.5 h-3.5 shrink-0 ${
                            enhanceStatusTone === 'ready'
                              ? 'text-[#0F766E]'
                              : enhanceStatusTone === 'warn'
                                ? 'text-[#E11D48]'
                                : 'text-[#E11D48]/80'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={
                            enhanceStatusTone === 'ready'
                              ? 'text-[#0F766E]'
                              : enhanceStatusTone === 'warn'
                                ? 'text-[#9F1239]'
                                : 'text-[#525252]'
                          }
                        >
                          {enhanceStatusMessage}
                        </span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#E11D48]/70" aria-hidden="true" />
                        <span className="text-[#737373]">
                          {enhanceQuotaExhausted
                            ? 'AI enhancement is resting for a moment—you can type and send your inquiry normally.'
                            : 'Select one or more services or pause typing to let AI refine your description.'}
                        </span>
                      </>
                    )}
                  </div>
                </label>

                <Magnetic strength={0.16} className="w-full">
                  <button
                    type="submit"
                    disabled={isBusy}
                    aria-busy={isBusy}
                    className="w-full min-h-[52px] group inline-flex items-center justify-center gap-2.5 px-7 py-4 bg-[#E11D48] text-white rounded-full shadow-[0_12px_28px_-10px_rgba(225,29,72,0.5)] transition-all duration-200 [@media(hover:hover)]:hover:bg-[#111111] [@media(hover:hover)]:hover:shadow-[0_14px_30px_-10px_rgba(17,17,17,0.4)] [@media(hover:hover)]:hover:-translate-y-0.5 disabled:opacity-75 disabled:hover:translate-y-0 disabled:cursor-wait touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span className="font-label text-label-lg uppercase tracking-wider">
                          Sending your inquiry...
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-label text-label-lg uppercase tracking-wider">
                          Send Inquiry
                        </span>
                        <ArrowRight
                          className="w-4 h-4 transition-transform duration-200 [@media(hover:hover)]:group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </>
                    )}
                  </button>
                </Magnetic>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
