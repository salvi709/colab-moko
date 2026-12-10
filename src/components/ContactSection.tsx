import { useState, useEffect, useRef, type FormEvent } from 'react';
import { Check, ArrowRight, RotateCcw } from 'lucide-react';
import { Magnetic } from './Magnetic';
import { FloatingStudioMarker } from './StudioMotionPrimitives';
import { gsap } from '../lib/gsap';

interface ContactSectionProps {
  preselectedDiscipline?: string | null;
  openComposerSignal?: number;
}

const INQUIRY_OPTIONS = [
  'Web Development',
  'UI/UX Design',
  'Branding',
  'Graphic Design',
  'Video Editing',
  'Full Studio Collaboration',
];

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
  const [submitted, setSubmitted] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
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
      setSubmitted(false);
    }
  }, [preselectedDiscipline]);

  useEffect(() => {
    if (openComposerSignal > 0) {
      setSubmitted(false);
      const timer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 320);
      return () => window.clearTimeout(timer);
    }
  }, [openComposerSignal]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Please provide a valid email address.');
      return;
    }

    if (trimmedMessage.length < 10) {
      setError('Please share a brief overview of your project (at least 10 characters).');
      return;
    }

    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    setFullName('');
    setEmail('');
    setPhone('');
    setInquiryType('');
    setMessage('');
    setError('');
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
              Available for select commissions across web, brand, and motion. Share your idea, goals, or timeline—a rough brief is completely fine.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 mt-2 border-t border-white/12">
              <a
                href="mailto:hello@mokostudio.example"
                className="group rounded-2xl bg-white/[0.04] hover:bg-white/[0.075] border border-white/10 hover:border-white/20 p-5 transition-all duration-200 flex flex-col gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#E11D48]"
              >
                <span className="font-mono text-mono-sm text-[#FB7185] uppercase">
                  DIRECT ENQUIRY
                </span>
                <span className="font-headline text-title-md text-[#FAFAF9] break-all group-hover:text-white">
                  hello@mokostudio.example
                </span>
              </a>

              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5 flex flex-col gap-1.5">
                <span className="font-mono text-mono-sm text-[#5EEAD4] uppercase">
                  STUDIO HOURS · MON–FRI
                </span>
                <span className="font-mono text-mono-md text-[#FAFAF9] tabular-nums">
                  +81 3 5550 0194
                </span>
              </div>
            </div>
          </div>

          {/* Right column: Soft rounded light-surface card housing the inquiry form */}
          <div
            ref={formCardRef}
            className="col-span-12 lg:col-span-6 flex flex-col gap-unit-lg rounded-[26px] bg-white text-[#111111] border border-white/80 p-7 sm:p-9 tactile-navy will-change-transform"
          >
            {submitted ? (
              <div className="flex flex-col gap-unit-md py-unit-sm">
                <div className="flex items-center justify-between border-b border-[#111111]/[0.08] pb-4">
                  <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                    ENQUIRY RECEIVED
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-[#111111] uppercase">
                    <Check className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                    Logged
                  </span>
                </div>
                <h3 className="font-headline text-headline-md text-[#111111]">
                  Thank you, {fullName.trim()}.
                </h3>
                <p className="font-body text-body-md text-[#737373] text-pretty">
                  We have logged your{' '}
                  <span className="text-[#111111] font-medium">
                    {inquiryType || 'studio'}
                  </span>{' '}
                  enquiry. Both co-founders review every brief directly and reply within two business days to{' '}
                  <span className="text-[#111111] font-medium">{email.trim()}</span>
                  {phone.trim() ? ` (or ${phone.trim()})` : ''}.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] text-[#FAFAF9] rounded-full font-label text-label-lg uppercase tracking-wider hover:bg-[#E11D48] text-white transition-all duration-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Send another enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                <div className="flex items-center justify-between border-b border-[#111111]/[0.08] pb-4">
                  <span className="font-mono text-mono-sm text-[#0F766E] uppercase">
                    PROJECT BRIEF
                  </span>
                  <span className="font-mono text-mono-sm text-[#737373] uppercase">
                    * Required
                  </span>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl p-4 bg-[#FFF1F2] text-[#9F1239] border border-[#E11D48]/25 font-body text-body-md"
                  >
                    {error}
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
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="What should I call you?"
                      required
                      className="w-full rounded-xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12"
                    />
                  </label>

                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Email address *
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Where the reply should land"
                      required
                      className="w-full rounded-xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Phone number (optional)
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full rounded-xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12"
                    />
                  </label>

                  <label className="flex flex-col gap-2">
                    <span className="font-mono text-mono-sm text-[#111111] uppercase">
                      Inquiry type
                    </span>
                    <select
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value)}
                      className="w-full rounded-xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12"
                    >
                      <option value="">Choose the closest fit</option>
                      {INQUIRY_OPTIONS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="flex flex-col gap-2">
                  <span className="font-mono text-mono-sm text-[#111111] uppercase">
                    Message *
                  </span>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share the idea, goals, or timeline. A rough brief is completely fine."
                    required
                    className="w-full rounded-xl px-4 py-3 bg-[#FAFAF9] border border-[#111111]/12 text-[#111111] placeholder:text-[#737373]/70 font-body text-body-md transition-all hover:border-[#111111]/25 focus:bg-white focus:outline-none focus:border-[#E11D48] focus:ring-4 focus:ring-[#E11D48]/12 resize-y"
                  />
                </label>

                <Magnetic strength={0.16} className="w-full">
                  <button
                    type="submit"
                    className="w-full group inline-flex items-center justify-center gap-2.5 px-7 py-4 bg-[#E11D48] text-white rounded-full shadow-[0_12px_28px_-10px_rgba(225,29,72,0.5)] transition-all duration-200 hover:bg-[#111111] hover:shadow-[0_14px_30px_-10px_rgba(17,17,17,0.4)] hover:-translate-y-0.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                  >
                    <span className="font-label text-label-lg uppercase tracking-wider">
                      Send enquiry
                    </span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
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
