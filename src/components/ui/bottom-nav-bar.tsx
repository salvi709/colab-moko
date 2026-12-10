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
};

export function BottomNavBar({
  items = DEFAULT_NAV_ITEMS,
  activeHref,
  onSelect,
  className,
  defaultIndex = 0,
  stickyBottom = false,
  tone = 'light',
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
          'backdrop-blur-2xl backdrop-saturate-150 rounded-full flex items-center p-1.5 gap-1 max-w-full transition-colors duration-300',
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
              key={item.href}
              type="button"
              whileTap={reduceMotion ? undefined : { scale: 0.96 }}
              onClick={() => handleItemClick(item, idx)}
              aria-label={item.label}
              aria-current={isActive ? 'location' : undefined}
              title={item.label}
              className={cn(
                'relative flex items-center justify-center rounded-full h-9 min-w-[36px] px-2.5 transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-1',
                isActive
                  ? isDark
                    ? 'bg-[#FAFAF9] text-[#111111] shadow-sm'
                    : 'bg-deep-navy text-light-on-primary shadow-sm'
                  : isDark
                    ? 'bg-transparent text-[#FAFAF9]/75 hover:text-[#FAFAF9] hover:bg-white/[0.12]'
                    : 'bg-transparent text-deep-navy/65 hover:text-deep-navy hover:bg-light-surface-container'
              )}
            >
              <Icon
                size={17}
                strokeWidth={isActive ? 2.1 : 1.85}
                aria-hidden="true"
                className={cn(
                  'shrink-0 transition-colors duration-200',
                  isActive
                    ? isDark
                      ? 'text-[#E11D48]'
                      : 'text-[#FB7185]'
                    : 'text-current'
                )}
              />

              <m.div
                initial={false}
                animate={{
                  width: isActive ? 'auto' : 0,
                  opacity: isActive ? 1 : 0,
                  marginLeft: isActive ? 6 : 0,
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
                    'font-label text-[11px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap select-none pr-1 transition-opacity duration-150',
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
