'use client';

import { useState, type ComponentType } from 'react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Compass,
  Cpu,
  Layers,
  MessageCircle,
  Users,
  Workflow,
  type LucideProps,
} from 'lucide-react';
import { cn } from '../../lib/utils';

export interface NavBarItem {
  label: string;
  href: string;
  icon: ComponentType<LucideProps>;
}

export const DEFAULT_NAV_ITEMS: NavBarItem[] = [
  { label: 'Studio', href: '#top', icon: Compass },
  { label: 'Work', href: '#work', icon: Layers },
  { label: 'Philosophy', href: '#philosophy', icon: BookOpen },
  { label: 'Capabilities', href: '#capabilities', icon: Cpu },
  { label: 'Process', href: '#process', icon: Workflow },
  { label: 'Enquiry', href: '#contact', icon: MessageCircle },
  { label: 'Founders', href: '#founders', icon: Users },
];

type BottomNavBarProps = {
  items?: NavBarItem[];
  activeHref?: string;
  onSelect?: (item: NavBarItem, index: number) => void;
  className?: string;
  defaultIndex?: number;
  stickyBottom?: boolean;
  tone?: 'light' | 'dark';
  compact?: boolean;
};

export function BottomNavBar({
  items = DEFAULT_NAV_ITEMS,
  activeHref,
  onSelect,
  className,
  defaultIndex = 0,
  stickyBottom = false,
  tone = 'light',
  compact = false,
}: BottomNavBarProps) {
  const [internalIndex, setInternalIndex] = useState(defaultIndex);
  const reduceMotion = useReducedMotion();
  const isDark = tone === 'dark';

  const controlledIndex =
    activeHref !== undefined
      ? items.findIndex((item) => item.href === activeHref)
      : -1;
  const activeIndex =
    controlledIndex >= 0
      ? controlledIndex
      : activeHref !== undefined
        ? 0
        : internalIndex;

  const handleItemClick = (item: NavBarItem, idx: number) => {
    if (activeHref === undefined) {
      setInternalIndex(idx);
    }
    onSelect?.(item, idx);
  };

  return (
    <LazyMotion features={domAnimation}>
      <m.nav
        initial={false}
        animate={{ scale: 1, opacity: 1 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 320, damping: 28 }
        }
        aria-label="Primary Section Navigation"
        className={cn(
          'backdrop-blur-2xl backdrop-saturate-150 rounded-full flex items-center max-w-full transition-colors duration-300',
          compact
            ? 'p-0.5 min-[375px]:p-1 gap-0.5'
            : 'p-1 lg:p-1.5 gap-0.5 lg:gap-1',
          isDark
            ? 'bg-white/[0.08] border border-white/[0.15] shadow-[0_14px_34px_-16px_rgba(0,0,0,0.8)]'
            : 'bg-white/75 border border-[#111111]/[0.09] shadow-[0_14px_34px_-16px_rgba(17,17,17,0.14)]',
          stickyBottom && 'fixed inset-x-0 bottom-4 mx-auto z-20 w-fit',
          className
        )}
      >
        {items.map((item, idx) => {
          const Icon = item.icon;
          const isActive = activeIndex === idx;

          return (
            <m.button
              key={compact ? idx : item.href}
              type="button"
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
              onClick={() => handleItemClick(item, idx)}
              aria-label={item.label}
              aria-current={isActive ? 'location' : undefined}
              title={item.label}
              className={cn(
                'relative flex items-center justify-center rounded-full shrink-0 transition-colors duration-200 touch-manipulation cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-1',
                compact
                  ? 'h-9 min-[375px]:h-10 min-w-[26px] min-[375px]:min-w-[28px] px-1.5 min-[400px]:px-2'
                  : 'h-10 md:h-9 min-w-[36px] px-2 lg:px-2.5',
                isActive
                  ? isDark
                    ? 'bg-[#FAFAF9] text-[#111111] shadow-sm'
                    : 'bg-deep-navy text-light-on-primary shadow-sm'
                  : isDark
                    ? 'bg-transparent text-[#FAFAF9]/75 [@media(hover:hover)]:hover:text-[#FAFAF9] [@media(hover:hover)]:hover:bg-white/[0.12]'
                    : 'bg-transparent text-deep-navy/65 [@media(hover:hover)]:hover:text-deep-navy [@media(hover:hover)]:hover:bg-light-surface-container'
              )}
            >
              <Icon
                strokeWidth={isActive ? 2.1 : 1.85}
                aria-hidden="true"
                className={cn(
                  'shrink-0 transition-colors duration-200',
                  compact
                    ? 'w-[14px] h-[14px] min-[375px]:w-[16px] min-[375px]:h-[16px]'
                    : 'w-[17px] h-[17px]',
                  isActive ? 'text-[#E11D48]' : 'text-current'
                )}
              />

              <m.div
                initial={false}
                animate={{
                  width: isActive ? 'auto' : 0,
                  opacity: isActive ? 1 : 0,
                  marginLeft: isActive ? (compact ? 4 : 6) : 0,
                }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        width: { type: 'spring', stiffness: 380, damping: 34 },
                        opacity: { duration: 0.16 },
                        marginLeft: { duration: 0.16 },
                      }
                }
                className="overflow-hidden flex items-center"
              >
                <span
                  className={cn(
                    'font-label font-semibold uppercase whitespace-nowrap select-none transition-opacity duration-150',
                    compact
                      ? 'text-[9px] min-[375px]:text-[10px] tracking-[0.03em] min-[375px]:tracking-[0.05em] pr-0.5 max-w-[56px] min-[360px]:max-w-none truncate'
                      : 'text-[10px] lg:text-[11px] tracking-[0.07em] lg:tracking-[0.08em] pr-1',
                    isActive
                      ? isDark
                        ? 'text-[#111111]'
                        : 'text-light-on-primary'
                      : 'opacity-0'
                  )}
                >
                  {item.label}
                </span>
              </m.div>
            </m.button>
          );
        })}
      </m.nav>
    </LazyMotion>
  );
}

export default BottomNavBar;
