import { useEffect, useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { LanguageInfo } from '../types';
import { Icon } from './Icons';

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

type ButtonVariant = 'primary' | 'accent' | 'soft' | 'ghost' | 'dark' | 'danger' | 'teal';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-cream hover:bg-ink-soft shadow-soft',
  accent: 'bg-coral text-white hover:bg-[#dc5c3e] shadow-soft',
  soft: 'border border-line bg-cream text-ink hover:bg-white',
  ghost: 'text-muted hover:bg-ink/[0.06] hover:text-ink',
  dark: 'border border-white/10 bg-white/[0.08] text-cream hover:bg-white/[0.14]',
  danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
  teal: 'bg-teal text-white hover:bg-[#19685c] shadow-soft',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
  icon: 'h-10 w-10',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      {...props}
      className={cn(
        'focus-ring inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-45',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      {...props}
      aria-label={label}
      title={label}
      className={cn(
        'focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line/80 bg-cream/80 text-muted transition-colors hover:bg-white hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}

type BadgeTone = 'neutral' | 'coral' | 'teal' | 'gold' | 'plum' | 'ink';

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: 'bg-ink/[0.05] text-muted',
  coral: 'bg-coral-soft text-[#b9462d]',
  teal: 'bg-teal-soft text-[#146458]',
  gold: 'bg-gold-soft text-[#8d6515]',
  plum: 'bg-plum-soft text-[#5b4194]',
  ink: 'bg-ink text-cream',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide',
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  tone = 'coral',
  className,
}: {
  value: number;
  tone?: 'coral' | 'teal' | 'gold' | 'ink' | 'plum';
  className?: string;
}) {
  const colors = {
    coral: 'bg-coral',
    teal: 'bg-teal',
    gold: 'bg-gold',
    ink: 'bg-ink',
    plum: 'bg-plum',
  };
  return (
    <div className={cn('h-2 overflow-hidden rounded-full bg-ink/[0.07]', className)}>
      <div
        className={cn('h-full rounded-full transition-all duration-700 ease-out', colors[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function Ring({
  value,
  size = 148,
  stroke = 11,
  color = '#ec6a4b',
  track = 'rgba(255,255,255,0.14)',
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, value));
  const dash = (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h2 className="font-display text-[1.65rem] leading-tight tracking-tight text-ink sm:text-[1.8rem]">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function Logo({ inverted = false, compact = false }: { inverted?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={cn(
          'grid h-10 w-10 shrink-0 place-items-center rounded-2xl shadow-soft',
          inverted ? 'bg-cream text-ink' : 'bg-ink text-cream',
        )}
      >
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M3.5 15.5c2.4-1 3.3-6 5.6-6 2.4 0 2.6 5.2 5 5.2 2.3 0 3-4.2 6.4-6"
            stroke="#ec6a4b"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="19" cy="6.5" r="1.7" fill="currentColor" />
        </svg>
      </span>
      {!compact && (
        <span className={cn('font-display text-[1.35rem] tracking-tight', inverted ? 'text-cream' : 'text-ink')}>
          Fluenta
        </span>
      )}
    </div>
  );
}

export function LanguageChip({
  language,
  size = 'md',
  showName = false,
}: {
  language: LanguageInfo;
  size?: 'sm' | 'md';
  showName?: boolean;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-bold',
        size === 'sm' ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]',
      )}
      style={{ backgroundColor: language.soft, color: language.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: language.color }} />
      {language.codeLabel}
      {showName && <span className="font-semibold">{language.name}</span>}
    </span>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  size = 'md',
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const titleId = useId();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' };

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-3 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Kapat"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/45 backdrop-blur-[3px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-[28px] border border-line bg-cream shadow-soft animate-pop-in',
          widths[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4 sm:px-6">
          <div>
            <h2 id={titleId} className="font-display text-2xl leading-tight tracking-tight">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          <IconButton label="Kapat" onClick={onClose} className="mt-0.5">
            <Icon name="close" size={17} />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="border-t border-line/70 bg-cream/80 px-5 py-4 sm:px-6">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 2800);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return createPortal(
    <div className="fixed bottom-24 left-1/2 z-[90] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 animate-pop-in rounded-2xl bg-ink px-4 py-3 text-center text-sm font-medium text-cream shadow-soft lg:bottom-8">
      {message}
    </div>,
    document.body,
  );
}
