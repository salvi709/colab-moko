import {
  useState,
  useEffect,
  useRef,
  useId,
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
  MessageSquareMore,
  CheckCircle2,
} from 'lucide-react';
import { Magnetic } from './Magnetic';
import { FloatingStudioMarker } from './StudioMotionPrimitives';
import { gsap } from '../lib/gsap';

interface ContactSectionProps {
  preselectedDiscipline?: string | null;
  openComposerSignal?: number;
}

type InquiryStatus = 'ACCEPT' | 'CLARIFICATION_REQUIRED' | 'REJECT';

interface ValidationFeedback {
  status: InquiryStatus;
  category: string;
  confidence: number;
  reason: string;
  suggested_message: string;
}

interface InquiryOptionItem {
  value: string;
  label: string;
  description: string;
}

const INQUIRY_OPTION_ITEMS: InquiryOptionItem[] = [
  {
    value: 'Web Development',
    label: 'Web Development',
    description: 'Custom sites, React apps & interactive motion',
  },
  {
    value: 'UI/UX Design',
    label: 'UI/UX Design',
    description: 'Product interfaces, design systems & prototypes',
  },
  {
    value: 'Branding',
    label: 'Branding',
    description: 'Visual identity, wordmarks & brand guidelines',
  },
  {
    value: 'Graphic Design',
    label: 'Graphic Design',
    description: 'Editorial print, posters & campaign assets',
  },
  {
    value: 'Video Editing',
    label: 'Video Editing',
    description: 'Kinetic films, reels & post-production',
  },
  {
    value: 'Full Studio Collaboration',
    label: 'Full Studio Collaboration',
    description: 'End-to-end web, brand & visual direction',
  },
];

const STUDIO_COMMITMENTS = [
  {
    index: '01',
    title: 'Direct Co-Founder Review',
    detail: 'Every brief is read personally by Prajwal & Sarthak—never routed through account layers.',
    accent: 'text-[#FB7185]',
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
    accent: 'text-[#FB7185]',
  },
] as const;

interface InquiryTypeSelectProps {
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

function InquiryTypeSelect({ value, disabled = false, onChange }: InquiryTypeSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(() => {
    const idx = INQUIRY_OPTION_ITEMS.findIndex((opt) => opt.value === value);
    return idx >= 0 ? idx : 0;
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const labelId = useId();

  useEffect(() => {
    const idx = INQUIRY_OPTION_ITEMS.findIndex((opt) => opt.value === value);
    if (idx >= 0) {
      setHighlightedIndex(idx);
    }
  }, [value]);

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

  const selectedOption = INQUIRY_OPTION_ITEMS.find((opt) => opt.value === value);

  const commitSelection = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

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
      if (chosen) commitSelection(chosen.value);
    } else if (event.key === 'Tab' && isOpen) {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative flex flex-col gap-2">
      <span id={labelId} className="font-mono text-mono-sm text-[#111111] uppercase">
        Inquiry type
      </span>

      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-labelledby={labelId}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`w-full rounded-2xl px-4 py-3 text-left flex items-center justify-between gap-3 border font-body text-body-md transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
          isOpen
            ? 'bg-white border-[#E11D48] ring-4 ring-[#E11D48]/12 text-[#111111]'
            : 'bg-[#FAFAF9] border-[#111111]/12 hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12'
        }`}
      >
        <span className={`truncate ${selectedOption ? 'text-[#111111]' : 'text-[#737373]/80'}`}>
          {selectedOption ? selectedOption.label : 'Choose the closest fit'}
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
          aria-labelledby={labelId}
          className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 rounded-[24px] bg-white/95 backdrop-blur-xl border border-[#111111]/10 shadow-[0_24px_48px_-14px_rgba(17,17,17,0.22)] p-2 flex flex-col gap-1"
        >
          {value && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => commitSelection('')}
              className="w-full text-left px-3.5 py-2 rounded-2xl text-xs font-mono uppercase tracking-[0.12em] text-[#737373] hover:text-[#111111] hover:bg-[#F4F4F1] transition-colors cursor-pointer"
            >
              Clear selection
            </button>
          )}

          {INQUIRY_OPTION_ITEMS.map((option, index) => {
            const isSelected = option.value === value;
            const isHighlighted = index === highlightedIndex;

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(index)}
                onClick={() => commitSelection(option.value)}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-[#111111] text-[#FAFAF9] shadow-xs'
                    : isHighlighted
                      ? 'bg-[#FFF1F2] text-[#111111]'
                      : 'text-[#111111] hover:bg-[#FAFAF9]'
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
                {isSelected && (
                  <Check className="w-4 h-4 shrink-0 text-[#FB7185]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function validatePhoneInput(rawPhone: string): string | null {
  const cleaned = rawPhone.trim();
  if (!cleaned) {
    return 'Please enter your phone number.';
  }
  if (!/^[+\d\s().-]+$/.test(cleaned)) {
    return 'Please enter a valid phone number using digits and standard symbols.';
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 16) {
    return 'Please enter a complete phone number (7 to 16 digits).';
  }
  return null;
}

export function ContactSection({
  preselectedDiscipline,
  openComposerSignal = 0,
}: ContactSectionProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [inquiryType, setInquiryType] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [retryableError, setRetryableError] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'validating' | 'submitting'>('idle');
  const [validationFeedback, setValidationFeedback] = useState<ValidationFeedback | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<{
    category: string;
    sheetsConfigured: boolean;
  } | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const formCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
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

    return () => mm.revert();
  }, []);

  useEffect(() => {
    if (preselectedDiscipline) {
      setInquiryType(preselectedDiscipline);
      setSubmittedRecord(null);
      setValidationFeedback(null);
    }
  }, [preselectedDiscipline]);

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

  const runValidationAndSubmit = async () => {
    setError('');
    setRetryableError(false);
    setValidationFeedback(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      nameInputRef.current?.focus();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Please provide a valid email address.');
      return;
    }

    const phoneError = validatePhoneInput(trimmedPhone);
    if (phoneError) {
      setError(phoneError);
      return;
    }

    if (trimmedMessage.length < 2) {
      setError('Please share a few details about your project or inquiry.');
      messageInputRef.current?.focus();
      return;
    }

    setPhase('validating');

    try {
      // Step 1: Validate ONLY inquiry context via LLM (no unnecessary PII sent)
      const validateRes = await fetch('/api/inquiries/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryType,
          message: trimmedMessage,
        }),
      });

      const validateData = (await validateRes.json().catch(() => null)) as
        | { ok?: boolean; validation?: ValidationFeedback; error?: string; retryable?: boolean }
        | null;

      if (!validateRes.ok || !validateData?.validation) {
        setError(
          validateData?.error ||
            'Unable to verify your inquiry right now. Please try again in a moment.'
        );
        setRetryableError(validateData?.retryable ?? true);
        setPhase('idle');
        return;
      }

      const result = validateData.validation;
      setValidationFeedback(result);

      if (result.status !== 'ACCEPT') {
        setPhase('idle');
        if (result.status === 'CLARIFICATION_REQUIRED') {
          messageInputRef.current?.focus();
        }
        return;
      }

      // Step 2: Accepted — show brief "Looks good!" feedback and submit to server (which revalidates before saving)
      setPhase('submitting');
      await new Promise((resolve) => window.setTimeout(resolve, 420));

      const submitRes = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: trimmedName,
          email: trimmedEmail,
          phone: trimmedPhone,
          inquiryType,
          message: trimmedMessage,
        }),
      });

      const submitData = (await submitRes.json().catch(() => null)) as
        | {
            ok?: boolean;
            saved?: boolean;
            sheetsConfigured?: boolean;
            validation?: ValidationFeedback;
            error?: string;
            retryable?: boolean;
          }
        | null;

      if (!submitRes.ok || !submitData?.ok || !submitData.saved) {
        if (submitData?.validation && submitData.validation.status !== 'ACCEPT') {
          setValidationFeedback(submitData.validation);
        } else {
          setError(
            submitData?.error ||
              'We could not complete your submission right now. Please try again in a moment.'
          );
          setRetryableError(submitData?.retryable ?? true);
        }
        setPhase('idle');
        return;
      }

      setSubmittedRecord({
        category:
          inquiryType || submitData.validation?.category || result.category || 'Studio Inquiry',
        sheetsConfigured: Boolean(submitData.sheetsConfigured),
      });
      setPhase('idle');
    } catch {
      setError(
        'A network issue interrupted inquiry verification. Please check your connection and try again.'
      );
      setRetryableError(true);
      setPhase('idle');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    void runValidationAndSubmit();
  };

  const handleReset = () => {
    setSubmittedRecord(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setInquiryType('');
    setMessage('');
    setError('');
    setRetryableError(false);
    setValidationFeedback(null);
    setPhase('idle');
  };

  return (
    <section
      ref={sectionRef}
      id="contact"
      data-surface-tone="dark"
      className="relative overflow-hidden bg-[#111111] text-[#FAFAF9] py-section-gap-lg"
    >
      {/* Ambient studio lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full bg-[#E11D48]/[0.11] blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 w-[440px] h-[440px] rounded-full bg-[#0F766E]/[0.12] blur-[140px]"
      />

      <div className="relative max-w-[1440px] mx-auto px-unit-lg lg:px-unit-2xl">
        <div className="grid grid-cols-12 gap-unit-xl items-start">
          {/* Left column: Moko Studio editorial headline & direct details */}
          <div ref={leftColRef} className="col-span-12 lg:col-span-6 flex flex-col gap-unit-lg">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono text-mono-sm text-[#FB7185] uppercase">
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
                className="italic font-semibold text-[#FB7185] text-[1.06em]"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/12">
              <a
                href="mailto:hello@mokostudio.example"
                className="group rounded-2xl bg-white/[0.04] hover:bg-white/[0.075] border border-white/10 hover:border-[#FB7185]/40 p-5 transition-all duration-200 flex flex-col gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E11D48]"
              >
                <span className="font-mono text-mono-sm text-[#FB7185] uppercase">
                  DIRECT ENQUIRY
                </span>
                <span className="font-headline text-title-md text-[#FAFAF9] break-all group-hover:text-white">
                  hello@mokostudio.example
                </span>
              </a>

              <a
                href="tel:+81355500194"
                className="group rounded-2xl bg-white/[0.04] hover:bg-white/[0.075] border border-white/10 hover:border-[#5EEAD4]/40 p-5 transition-all duration-200 flex flex-col gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5EEAD4]"
              >
                <span className="font-mono text-mono-sm text-[#5EEAD4] uppercase">
                  STUDIO HOURS · MON–FRI
                </span>
                <span className="font-mono text-mono-md text-[#FAFAF9] tabular-nums group-hover:text-white">
                  +81 3 5550 0194
                </span>
              </a>
            </div>
          </div>

          {/* Right column: Soft rounded light-surface card housing the inquiry form */}
          <div
            ref={formCardRef}
            className="col-span-12 lg:col-span-6 flex flex-col gap-unit-lg rounded-[28px] bg-white text-[#111111] border border-white/80 p-7 sm:p-9 tactile-navy will-change-transform shadow-[0_32px_70px_-28px_rgba(0,0,0,0.6)]"
          >
            {submittedRecord ? (
              <div className="flex flex-col gap-unit-md py-unit-sm">
                <div className="flex items-center justify-between border-b border-[#111111]/[0.08] pb-4">
                  <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                    ENQUIRY RECEIVED
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#0F766E]/20 px-3 py-1 font-mono text-[11px] text-[#0F766E] uppercase">
                    <Check className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                    Verified &amp; Logged
                  </span>
                </div>

                <h3 className="font-headline text-headline-md text-[#111111]">
                  Thank you, {fullName.trim()}.
                </h3>

                <p className="font-body text-body-md text-[#525252] text-pretty leading-relaxed">
                  Your{' '}
                  <span className="text-[#111111] font-semibold">
                    {submittedRecord.category}
                  </span>{' '}
                  enquiry has been verified and recorded. Both co-founders review every brief directly and reply within two business days to{' '}
                  <span className="text-[#111111] font-medium">{email.trim()}</span> or{' '}
                  <span className="text-[#111111] font-medium tabular-nums">{phone.trim()}</span>.
                </p>

                <div className="rounded-2xl bg-[#FAFAF9] border border-[#111111]/[0.08] p-4 flex flex-col gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                    Submitted Brief Summary
                  </span>
                  <p className="font-body text-sm text-[#111111] line-clamp-3">
                    {message.trim()}
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] text-[#FAFAF9] rounded-full font-label text-label-lg uppercase tracking-wider hover:bg-[#E11D48] hover:text-white transition-all duration-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Send another enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111111]/[0.08] pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                      PROJECT BRIEF
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F4F1] px-2.5 py-0.5 font-mono text-[10px] text-[#525252] uppercase tracking-wider">
                      <Sparkles className="w-2.5 h-2.5 text-[#E11D48]" aria-hidden="true" />
                      AI Brief Screening
                    </span>
                  </div>
                  <span className="font-mono text-mono-sm text-[#737373] uppercase">
                    * Required
                  </span>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-2xl p-4 bg-[#FFF1F2] text-[#9F1239] border border-[#E11D48]/25 font-body text-body-md flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E11D48]" aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                    {retryableError && (
                      <button
                        type="button"
                        onClick={() => void runValidationAndSubmit()}
                        disabled={isBusy}
                        className="shrink-0 rounded-full bg-[#E11D48] px-3 py-1 text-xs font-label text-white hover:bg-[#111111] transition-colors cursor-pointer"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}

                {validationFeedback && validationFeedback.status === 'ACCEPT' && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-2xl p-4 bg-[#ECFDF5] text-[#065F46] border border-[#0F766E]/25 font-body text-sm flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0F766E]" aria-hidden="true" />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{validationFeedback.suggested_message}</span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#0F766E]">
                        Category: {validationFeedback.category}
                      </span>
                    </div>
                  </div>
                )}

                {validationFeedback && validationFeedback.status === 'CLARIFICATION_REQUIRED' && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-2xl p-4 bg-[#FFFBEB] text-[#78350F] border border-[#D97706]/25 font-body text-sm flex items-start gap-2.5"
                  >
                    <MessageSquareMore className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" aria-hidden="true" />
                    <div className="flex flex-col gap-1">
                      <span className="font-medium leading-relaxed">
                        {validationFeedback.suggested_message}
                      </span>
                      <span className="text-xs text-[#92400E]">
                        Tip: mention what you want to create (e.g., website, branding, UI/UX, or video) and any goals or timeline.
                      </span>
                    </div>
                  </div>
                )}

                {validationFeedback && validationFeedback.status === 'REJECT' && (
                  <div
                    role="alert"
                    className="rounded-2xl p-4 bg-[#FFF1F2] text-[#881337] border border-[#E11D48]/25 font-body text-sm flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#E11D48]" aria-hidden="true" />
                    <span className="leading-relaxed">
                      {validationFeedback.suggested_message}
                    </span>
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
                        if (error) setError('');
                      }}
                      placeholder="What should we call you?"
                      autoComplete="name"
                      required
                      aria-required="true"
                      className="w-full rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 disabled:opacity-60"
                    />
                  </label>

                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Email address *
                    </span>
                    <input
                      type="email"
                      value={email}
                      disabled={isBusy}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Where the reply should land"
                      autoComplete="email"
                      required
                      aria-required="true"
                      className="w-full rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 disabled:opacity-60"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Phone number *
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      disabled={isBusy}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="e.g. +91 98765 43210"
                      autoComplete="tel"
                      required
                      aria-required="true"
                      className="w-full rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 disabled:opacity-60"
                    />
                  </label>

                  <InquiryTypeSelect
                    value={inquiryType}
                    disabled={isBusy}
                    onChange={(nextType) => {
                      setInquiryType(nextType);
                      if (validationFeedback) setValidationFeedback(null);
                    }}
                  />
                </div>

                <label className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Message *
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
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (error) setError('');
                      if (validationFeedback) setValidationFeedback(null);
                    }}
                    placeholder="Share what you are building, your goals, or timeline. A rough brief is completely fine."
                    required
                    aria-required="true"
                    className="w-full rounded-2xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 resize-y disabled:opacity-60"
                  />
                </label>

                <Magnetic strength={0.16} className="w-full">
                  <button
                    type="submit"
                    disabled={isBusy}
                    aria-busy={isBusy}
                    className="w-full group inline-flex items-center justify-center gap-2.5 px-7 py-4 bg-[#E11D48] text-white rounded-full shadow-[0_12px_28px_-10px_rgba(225,29,72,0.5)] transition-all duration-200 hover:bg-[#111111] hover:shadow-[0_14px_30px_-10px_rgba(17,17,17,0.4)] hover:-translate-y-0.5 disabled:opacity-75 disabled:hover:translate-y-0 disabled:cursor-wait cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span className="font-label text-label-lg uppercase tracking-wider">
                          {phase === 'validating'
                            ? 'Reviewing your inquiry...'
                            : 'Submitting inquiry...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-label text-label-lg uppercase tracking-wider">
                          Send enquiry
                        </span>
                        <ArrowRight
                          className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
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
