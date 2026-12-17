import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useReducedMotion,
} from 'motion/react';
import {
  ArrowUp,
  ArrowUpRight,
  MessageCircle,
  Minus,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  MOKO_ASSISTANT_NAME,
  MOKO_INITIAL_GREETING,
  MOKO_STARTER_PROMPTS,
} from '../data/studioKnowledge';
import { useStudioContactConfig } from '../lib/contactConfig';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
}

interface MokoAssistantProps {
  onOpenProjectBrief: (suggestedDiscipline?: string) => void;
}

const MAX_INPUT_CHARS = 1200;
const CHAT_REQUEST_TIMEOUT_MS = 55_000;
const GLASS_EASE = [0.16, 1, 0.3, 1] as const;

function createGreetingMessage(): ChatMessage {
  return {
    id: 'greeting',
    role: 'assistant',
    text: MOKO_INITIAL_GREETING,
    createdAt: Date.now(),
  };
}

function formatMessageTimestamp(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(timestamp));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function inferDisciplineFromConversation(messages: ChatMessage[]): string | undefined {
  const recentText = messages
    .slice(-4)
    .map((msg) => msg.text.toLowerCase())
    .join(' ');

  if (/\b(ui\/ux|ux|ui|wireframe|prototype|interface|design system)\b/.test(recentText)) {
    return 'UI/UX Design';
  }
  if (/\b(video|film|reel|reels|edit|editing|motion|color grade)\b/.test(recentText)) {
    return 'Video Editing & Motion Graphics';
  }
  if (/\b(brand|branding|identity|wordmark|logo|graphic|poster|print|editorial layout|campaign)\b/.test(recentText)) {
    return 'Branding & Graphic Design';
  }
  if (/\b(creative direction|art direction)\b/.test(recentText)) {
    return 'Creative Direction';
  }
  if (/\b(web|website|portfolio|landing page|e-commerce|ecommerce|react|frontend|front-end|site)\b/.test(recentText)) {
    return 'Website Development';
  }
  return undefined;
}

function shouldOfferBriefAction(messageText: string, contactEmail?: string | null): boolean {
  if (contactEmail && messageText.toLowerCase().includes(contactEmail.toLowerCase())) {
    return true;
  }
  return /\b(brief|enquiry|inquiry|contact|quote|estimate|cost|pricing|scope|timeline|budget|project|collaborat|inquiry section)\b/i.test(
    messageText
  );
}

function renderInlineFormattedText(
  line: string,
  contactEmail: string | null,
  phoneTargets: Array<{ display: string; telUrl: string }>
): ReactNode[] {
  const dynamicTokens: string[] = ['\\*\\*[^*]+\\*\\*'];
  if (contactEmail) {
    dynamicTokens.push(escapeRegExp(contactEmail));
  }
  for (const phone of phoneTargets) {
    if (phone.display) {
      dynamicTokens.push(escapeRegExp(phone.display));
    }
  }

  const tokenRegex = new RegExp(`(${dynamicTokens.join('|')})`, 'g');
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-deep-navy">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (contactEmail && part.toLowerCase() === contactEmail.toLowerCase()) {
      return (
        <a
          key={idx}
          href={`mailto:${contactEmail}`}
          className="underline decoration-amber/80 underline-offset-2 font-medium text-deep-navy [@media(hover:hover)]:hover:text-light-secondary transition-colors touch-manipulation break-words"
        >
          {part}
        </a>
      );
    }
    const matchedPhone = phoneTargets.find((item) => item.display === part);
    if (matchedPhone) {
      return (
        <a
          key={idx}
          href={matchedPhone.telUrl}
          className="underline decoration-amber/80 underline-offset-2 font-mono text-xs text-deep-navy"
        >
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function AssistantMessageBody({
  text,
  contactEmail,
  phoneTargets,
}: {
  text: string;
  contactEmail: string | null;
  phoneTargets: Array<{ display: string; telUrl: string }>;
}) {
  const blocks = text.split(/\n{2,}/);

  return (
    <div className="space-y-2.5">
      {blocks.map((block, blockIndex) => {
        const lines = block
          .split('\n')
          .map((l) => l.trimEnd())
          .filter((l) => l.trim().length > 0);

        if (lines.length === 0) return null;

        const allBullets = lines.every((line) => /^[-*•]\s+/.test(line.trim()));
        if (allBullets) {
          return (
            <ul key={blockIndex} className="space-y-1.5 pl-4 list-disc marker:text-amber">
              {lines.map((line, lineIdx) => (
                <li key={lineIdx} className="leading-relaxed">
                  {renderInlineFormattedText(
                    line.trim().replace(/^[-*•]\s+/, ''),
                    contactEmail,
                    phoneTargets
                  )}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <div key={blockIndex} className="space-y-1">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (/^[-*•]\s+/.test(trimmed)) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 pl-1">
                    <span aria-hidden="true" className="text-amber font-bold leading-relaxed">
                      •
                    </span>
                    <span className="leading-relaxed">
                      {renderInlineFormattedText(
                        trimmed.replace(/^[-*•]\s+/, ''),
                        contactEmail,
                        phoneTargets
                      )}
                    </span>
                  </div>
                );
              }
              return (
                <p key={lineIdx} className="leading-relaxed">
                  {renderInlineFormattedText(trimmed, contactEmail, phoneTargets)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function MokoAssistant({ onOpenProjectBrief }: MokoAssistantProps) {
  const contactConfig = useStudioContactConfig();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createGreetingMessage()]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    diagnostic?: string;
    retryMessages: ChatMessage[];
    retryable: boolean;
    quotaExhausted?: boolean;
  } | null>(null);

  const [canHover, setCanHover] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  const prefersReducedMotion = useReducedMotion();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inFlightRef = useRef(false);

  const phoneTargets = useMemo(
    () =>
      contactConfig.founders
        .filter((f) => Boolean(f.displayNumber && f.telUrl))
        .map((f) => ({
          display: f.displayNumber as string,
          telUrl: f.telUrl as string,
        })),
    [contactConfig.founders]
  );

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setCanHover(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setViewportHeight(null);
      return;
    }

    const mobileMq = window.matchMedia('(max-width: 639px)');
    const prevOverflow = document.body.style.overflow;
    if (mobileMq.matches) {
      document.body.style.overflow = 'hidden';
    }

    const updateViewport = () => {
      if (!mobileMq.matches) {
        setViewportHeight(null);
        return;
      }
      const nextHeight = window.visualViewport?.height ?? window.innerHeight;
      setViewportHeight(Math.round(nextHeight));
    };

    updateViewport();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', updateViewport);
    window.addEventListener('resize', updateViewport);

    const focusTimer = window.setTimeout(() => {
      if (!mobileMq.matches) {
        inputRef.current?.focus();
      }
    }, 180);

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = prevOverflow;
      vv?.removeEventListener('resize', updateViewport);
      window.removeEventListener('resize', updateViewport);
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    if (messages.length > 1 || isLoading || errorState) {
      container.scrollTop = container.scrollHeight;
    } else {
      container.scrollTop = 0;
    }
  }, [isOpen, messages, isLoading, errorState]);

  const sendConversation = async (conversation: ChatMessage[]) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsLoading(true);
    setErrorState(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), CHAT_REQUEST_TIMEOUT_MS);

    try {
      const payloadMessages = conversation
        .filter((msg) => msg.id !== 'greeting')
        .map(({ role, text }) => ({ role, text }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({ messages: payloadMessages }),
      });

      const contentType = response.headers.get('content-type') || '';
      const rawText = await response.text();
      const looksLikeHtml =
        contentType.includes('text/html') || /^\s*(?:<!doctype|<html)\b/i.test(rawText);

      let data: {
        success?: boolean;
        ok?: boolean;
        reply?: string;
        error?: string;
        retryable?: boolean;
        quotaExhausted?: boolean;
        diagnostic?: string;
      } | null = null;
      if (rawText && !looksLikeHtml) {
        try {
          data = JSON.parse(rawText) as {
            success?: boolean;
            ok?: boolean;
            reply?: string;
            error?: string;
            retryable?: boolean;
            quotaExhausted?: boolean;
            diagnostic?: string;
          } | null;
        } catch {
          data = null;
        }
      }

      if (response.redirected || looksLikeHtml || (response.ok && !data)) {
        setErrorState({
          message:
            'Your browser session or server preview intercepted this chat request. Please refresh the page and click Retry, or use the Inquiry section below.',
          diagnostic: `http=${response.status} contentType=${contentType || 'unknown'} redirected=${String(response.redirected)}`,
          retryMessages: conversation,
          retryable: true,
        });
        return;
      }

      const replyText = typeof data?.reply === 'string' ? data.reply.trim() : '';
      const explicitFailure = data?.success === false || data?.ok === false;
      if (!response.ok || explicitFailure || !replyText) {
        const isQuotaExhausted = Boolean(data?.quotaExhausted);
        const errorMessage =
          data?.error ||
          'Moko AI is temporarily unavailable right now. Please try again in a moment or use the Inquiry section below.';
        setErrorState({
          message: errorMessage,
          diagnostic: data?.diagnostic,
          retryMessages: conversation,
          retryable: isQuotaExhausted ? false : (data?.retryable ?? response.status >= 500),
          quotaExhausted: isQuotaExhausted,
        });
        return;
      }

      const receivedAt = Date.now();
      const assistantReply: ChatMessage = {
        id: `assistant-${receivedAt}`,
        role: 'assistant',
        text: replyText,
        createdAt: receivedAt,
      };
      setMessages((prev) => [...prev, assistantReply]);
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      setErrorState({
        message: isTimeout
          ? 'Moko AI took longer than expected to respond. Please click Retry or use the Inquiry section below.'
          : 'Unable to connect to Moko AI right now. Please check your connection and try again.',
        retryMessages: conversation,
        retryable: true,
      });
    } finally {
      window.clearTimeout(timeoutId);
      inFlightRef.current = false;
      setIsLoading(false);
    }
  };

  const handleSendText = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading || inFlightRef.current || errorState?.quotaExhausted) return;

    const sentAt = Date.now();
    const userMsg: ChatMessage = {
      id: `user-${sentAt}`,
      role: 'user',
      text: trimmed.slice(0, MAX_INPUT_CHARS),
      createdAt: sentAt,
    };

    const baseConversation =
      errorState && errorState.retryMessages.length > messages.length
        ? errorState.retryMessages
        : messages;

    const nextConversation = [...baseConversation, userMsg];
    setMessages(nextConversation);
    setInputValue('');
    void sendConversation(nextConversation);
  };

  const handleRetry = () => {
    if (!errorState || !errorState.retryable || errorState.quotaExhausted || isLoading || inFlightRef.current) return;
    void sendConversation(errorState.retryMessages);
  };

  const handleReset = () => {
    if (isLoading || inFlightRef.current) return;
    const greeting = createGreetingMessage();
    setMessages([greeting]);
    setErrorState((prev) =>
      prev?.quotaExhausted ? { ...prev, retryMessages: [greeting] } : null
    );
    setInputValue('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendText(inputValue);
    }
  };

  const showStarterPrompts = messages.length === 1 && !isLoading && !errorState;
  const lastMessage = messages[messages.length - 1];
  const showBriefCta =
    messages.length > 1 &&
    lastMessage?.role === 'assistant' &&
    !isLoading &&
    shouldOfferBriefAction(lastMessage.text, contactConfig.email);

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence>
        {isOpen && (
          <m.div
            key="moko-ambient-backdrop"
            aria-hidden="true"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: GLASS_EASE }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-40 bg-[#111111]/[0.07] backdrop-blur-[3px] sm:pointer-events-none"
          />
        )}
      </AnimatePresence>

      <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 left-3 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex flex-col items-end pointer-events-none">
        <AnimatePresence>
          {isOpen && (
            <m.section
              key="moko-glass-window"
              role="dialog"
              aria-label={MOKO_ASSISTANT_NAME}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.94, y: 14 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.95, y: 10 }
              }
              transition={{
                duration: prefersReducedMotion ? 0 : 0.26,
                ease: GLASS_EASE,
              }}
              style={{
                transformOrigin: 'bottom right',
                ...(viewportHeight !== null
                  ? { height: `${Math.max(300, Math.min(520, viewportHeight - 84))}px` }
                  : {}),
              }}
              className="pointer-events-auto mb-1 sm:mb-3 w-full sm:w-[408px] h-[min(520px,calc(100dvh-5.25rem))] sm:h-[min(600px,calc(100dvh-7.5rem))] rounded-[24px] sm:rounded-[28px] moko-glass-panel relative flex flex-col overflow-hidden"
            >
              {/* Soft ambient lighting layers inside the frosted glass */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <div className="absolute -top-20 -right-14 w-56 h-56 rounded-full bg-[#E11D48]/[0.13] blur-3xl" />
                <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-[#0F766E]/[0.12] blur-3xl" />
                <div className="absolute -top-10 left-1/4 w-44 h-24 rounded-full bg-white/55 blur-2xl" />
              </div>

              {/* Header */}
              <header className="relative z-10 px-5 py-3.5 bg-gradient-to-b from-[#111111]/[0.05] via-[#111111]/[0.02] to-transparent border-b border-[#111111]/[0.08] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    aria-hidden="true"
                    className="w-10 h-10 rounded-full bg-gradient-to-br from-[#262624] to-[#111111] text-light-on-primary shadow-[0_8px_20px_-6px_rgba(17,17,17,0.45),0_0_0_1px_rgba(225,29,72,0.34)] flex items-center justify-center shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 text-[#E11D48]" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-[15px] font-semibold tracking-tight text-deep-navy truncate">
                      {MOKO_ASSISTANT_NAME}
                    </h2>
                    <p className="font-body text-[12px] text-[#737373] truncate">
                      Official Studio Assistant
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {messages.length > 1 && (
                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={isLoading}
                      title="New conversation"
                      aria-label="Reset conversation"
                      className="w-11 h-11 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-deep-navy/65 [@media(hover:hover)]:hover:text-deep-navy [@media(hover:hover)]:hover:bg-[#181818]/[0.08] transition-colors touch-manipulation cursor-pointer disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title="Minimize"
                    aria-label="Minimize Moko AI"
                    className="hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-deep-navy/65 [@media(hover:hover)]:hover:text-deep-navy [@media(hover:hover)]:hover:bg-[#181818]/[0.08] transition-colors touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title="Close"
                    aria-label="Close Moko AI"
                    className="w-11 h-11 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-deep-navy/70 [@media(hover:hover)]:hover:text-deep-navy [@media(hover:hover)]:hover:bg-[#181818]/[0.08] transition-colors touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </header>

              {/* Messages */}
              <div
                ref={scrollContainerRef}
                className="moko-glass-scroll relative z-10 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-5 py-4 space-y-4"
              >
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <m.div
                      key={msg.id}
                      initial={
                        prefersReducedMotion || msg.id === 'greeting'
                          ? false
                          : { opacity: 0, y: 8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, ease: GLASS_EASE }}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[11px] font-medium text-[#737373] mb-1 px-1.5">
                        {isUser ? 'You' : MOKO_ASSISTANT_NAME}
                      </span>
                      <div
                        className={`max-w-[88%] px-4 py-3 text-[14px] font-body ${
                          isUser
                            ? 'rounded-[22px] rounded-tr-[6px] bg-gradient-to-br from-[#262624] via-[#111111] to-[#0B0B0B] text-[#FAFAF9] shadow-[0_10px_24px_-8px_rgba(17,17,17,0.38),inset_0_1px_0_rgba(255,255,255,0.16)]'
                            : 'rounded-[22px] rounded-tl-[6px] moko-glass-bubble text-deep-navy'
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                        ) : (
                          <AssistantMessageBody
                            text={msg.text}
                            contactEmail={contactConfig.email}
                            phoneTargets={phoneTargets}
                          />
                        )}
                      </div>
                      <time
                        dateTime={new Date(msg.createdAt).toISOString()}
                        className={`mt-1.5 px-1.5 text-[10px] sm:text-[11px] font-body text-[#737373]/85 tabular-nums select-none ${
                          isUser ? 'text-right' : 'text-left'
                        }`}
                      >
                        {formatMessageTimestamp(msg.createdAt)}
                      </time>
                    </m.div>
                  );
                })}

                {showStarterPrompts && (
                  <div className="pt-1.5">
                    <p className="text-[11px] font-medium text-deep-navy/55 mb-2 px-1">
                      Suggested questions
                    </p>
                    <div className="grid grid-cols-1 min-[350px]:grid-cols-2 gap-2">
                      {MOKO_STARTER_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleSendText(prompt)}
                          className="min-h-[44px] text-left px-3 sm:px-3.5 py-2.5 rounded-2xl bg-white/60 [@media(hover:hover)]:hover:bg-white/90 border border-white/80 [@media(hover:hover)]:hover:border-amber/60 shadow-[0_4px_14px_-6px_rgba(24,24,24,0.12)] [@media(hover:hover)]:hover:-translate-y-0.5 text-deep-navy font-body text-[12.5px] sm:text-[13px] font-medium transition-all duration-150 touch-manipulation cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {showBriefCta && (
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const discipline = inferDisciplineFromConversation(messages);
                        setIsOpen(false);
                        onOpenProjectBrief(discipline);
                      }}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#E11D48] to-[#BE123C] text-white font-label text-xs font-semibold shadow-[0_6px_18px_-6px_rgba(225,29,72,0.52),inset_0_1px_0_rgba(255,255,255,0.35)] [@media(hover:hover)]:hover:shadow-[0_10px_22px_-4px_rgba(225,29,72,0.65)] [@media(hover:hover)]:hover:-translate-y-0.5 transition-all duration-150 touch-manipulation cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-deep-navy"
                    >
                      <span>Open Project Brief</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {isLoading && (
                  <div className="flex flex-col items-start">
                    <span className="text-[11px] font-medium text-deep-navy/55 mb-1 px-1.5">
                      {MOKO_ASSISTANT_NAME}
                    </span>
                    <div
                      aria-live="polite"
                      className="px-4 py-3 rounded-[22px] rounded-tl-[6px] moko-glass-bubble text-deep-navy inline-flex items-center gap-2.5"
                    >
                      <span className="flex items-center gap-1" aria-hidden="true">
                        <span className="w-1.5 h-1.5 bg-amber rounded-full animate-pulse" />
                        <span className="w-1.5 h-1.5 bg-deep-navy/55 rounded-full animate-pulse [animation-delay:150ms]" />
                        <span className="w-1.5 h-1.5 bg-amber rounded-full animate-pulse [animation-delay:300ms]" />
                      </span>
                      <span className="text-xs font-body text-deep-navy/70">
                        Thinking...
                      </span>
                    </div>
                  </div>
                )}

                {errorState && (
                  <div
                    role="alert"
                    className="p-4 rounded-[20px] bg-[#FFF5F4]/85 backdrop-blur-md text-light-on-error-container border border-[#BA1A1A]/20 shadow-[0_8px_20px_-8px_rgba(186,26,26,0.14)] text-xs font-body space-y-2.5"
                  >
                    <p className="leading-relaxed">{errorState.message}</p>
                    {errorState.diagnostic && (
                      <p className="font-mono text-[10.5px] leading-snug opacity-80 break-words">
                        {errorState.diagnostic}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      {errorState.retryable && (
                        <button
                          type="button"
                          onClick={handleRetry}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-deep-navy text-light-on-primary [@media(hover:hover)]:hover:bg-[#E1224E] [@media(hover:hover)]:hover:text-white font-label text-xs font-medium transition-colors touch-manipulation cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Retry</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const discipline = inferDisciplineFromConversation(messages);
                          setIsOpen(false);
                          onOpenProjectBrief(discipline);
                        }}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E11D48] text-white [@media(hover:hover)]:hover:bg-[#111111] font-label text-xs font-medium transition-colors touch-manipulation cursor-pointer"
                      >
                        <span>Open Inquiry Form</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Floating Glass Pill Input Area */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendText(inputValue);
                }}
                className="relative z-10 px-3.5 pb-3.5 pt-2 bg-gradient-to-t from-[#FAFAF9]/50 via-[#FAFAF9]/15 to-transparent shrink-0"
              >
                <div className="moko-glass-input rounded-[28px] p-1.5 pl-4 flex items-end gap-2 transition-all duration-200 focus-within:border-[#E11D48]/65 focus-within:shadow-[0_10px_28px_-8px_rgba(17,17,17,0.18),0_0_0_3px_rgba(225,29,72,0.14)]">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={inputValue}
                    disabled={isLoading || Boolean(errorState?.quotaExhausted)}
                    maxLength={MAX_INPUT_CHARS}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      errorState?.quotaExhausted
                        ? 'Daily free limit reached — please use Open Inquiry Form above.'
                        : 'Ask about services or a project...'
                    }
                    aria-label="Message Moko AI"
                    className="flex-1 min-h-[40px] max-h-[96px] py-2.5 bg-transparent border-0 text-deep-navy placeholder:text-[#737373] font-body text-[16px] sm:text-[14px] leading-5 resize-none focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !inputValue.trim() || Boolean(errorState?.quotaExhausted)}
                    aria-label="Send message"
                    className="w-11 h-11 sm:w-10 sm:h-10 rounded-full shrink-0 flex items-center justify-center transition-all duration-200 touch-manipulation cursor-pointer bg-gradient-to-br from-[#E11D48] via-[#D81B44] to-[#BE123C] text-white shadow-[0_6px_16px_-4px_rgba(225,29,72,0.52),inset_0_1px_0_rgba(255,255,255,0.35)] [@media(hover:hover)]:hover:scale-[1.04] [@media(hover:hover)]:hover:shadow-[0_8px_20px_-3px_rgba(225,29,72,0.65)] active:scale-[0.96] disabled:bg-none disabled:bg-[#111111]/12 disabled:text-[#111111]/35 disabled:shadow-none disabled:scale-100 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-deep-navy"
                  >
                    <ArrowUp className="w-4 h-4" strokeWidth={2.4} aria-hidden="true" />
                  </button>
                </div>

                {inputValue.length > MAX_INPUT_CHARS - 200 && (
                  <div className="mt-1 flex justify-end px-2">
                    <span className="font-mono text-[10px] text-light-secondary">
                      {inputValue.length}/{MAX_INPUT_CHARS}
                    </span>
                  </div>
                )}
              </form>
            </m.section>
          )}
        </AnimatePresence>

        {/* Floating Glass Launcher */}
        <m.button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Minimize Moko AI' : 'Ask Moko AI — Open studio assistant'}
          whileHover={!canHover || prefersReducedMotion ? undefined : { y: -2 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
          transition={{ duration: 0.16, ease: GLASS_EASE }}
          className={`pointer-events-auto group moko-glass-launcher min-h-[44px] rounded-full px-4 py-3 text-light-on-primary items-center gap-2.5 touch-manipulation cursor-pointer transition-shadow duration-200 [@media(hover:hover)]:hover:shadow-[0_20px_42px_-10px_rgba(17,17,17,0.52),0_0_22px_-4px_rgba(225,29,72,0.32)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber ${
            isOpen ? 'hidden sm:inline-flex' : 'inline-flex'
          }`}
        >
          <span
            aria-hidden="true"
            className="w-6 h-6 rounded-full bg-[#E11D48]/18 border border-[#E11D48]/45 flex items-center justify-center text-[#E11D48] transition-transform duration-200 [@media(hover:hover)]:group-hover:scale-105"
          >
            {isOpen ? (
              <X className="w-3.5 h-3.5" strokeWidth={2.2} />
            ) : (
              <MessageCircle className="w-3.5 h-3.5" strokeWidth={2.2} />
            )}
          </span>
          <span className="font-label text-[13px] font-medium tracking-wide whitespace-nowrap">
            Ask Moko
          </span>
        </m.button>
      </div>
    </LazyMotion>
  );
}
