import { useState } from 'react';
import { LANGUAGES, LANGUAGE_LIST } from '../data/languages';
import { canUseLanguage, currentPlan } from '../lib/access';
import { actions, useApp } from '../store/appStore';
import { cn } from './ui';
import { Icon } from './Icons';
import { useUpgrade } from './UpgradeGate';

export function LanguageSwitcher({
  variant = 'light',
  align = 'down',
  compact = false,
}: {
  variant?: 'light' | 'dark';
  align?: 'up' | 'down';
  compact?: boolean;
}) {
  const state = useApp();
  const [open, setOpen] = useState(false);
  const { promptUpgrade } = useUpgrade();
  const active = LANGUAGES[state.settings.language];
  const plan = currentPlan(state);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={cn(
          'focus-ring flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-colors',
          variant === 'dark'
            ? 'border-white/10 bg-white/[0.06] text-cream hover:bg-white/[0.12]'
            : 'border-line bg-cream text-ink hover:bg-white',
          compact && 'px-2.5',
        )}
      >
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: active.color }} />
        {compact ? (
          <span>{active.codeLabel}</span>
        ) : (
          <>
            <span className="hidden sm:inline">{active.nativeName}</span>
            <span className="sm:hidden">{active.codeLabel}</span>
          </>
        )}
        <Icon name="chevron-down" size={14} className={cn('transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className="fixed inset-0 z-20 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="listbox"
            aria-label="Öğrenme dili"
            className={cn(
              'absolute right-0 z-30 w-60 animate-pop-in rounded-2xl border p-1.5 shadow-soft',
              align === 'up' ? 'bottom-full mb-2' : 'top-full mt-2',
              variant === 'dark' ? 'border-white/10 bg-ink-soft' : 'border-line bg-cream',
            )}
          >
            {LANGUAGE_LIST.map((language) => {
              const selected = language.code === state.settings.language;
              const locked = !canUseLanguage(state, language.code);
              return (
                <button
                  key={language.code}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    if (locked) {
                      setOpen(false);
                      promptUpgrade(
                        `${language.name} dili ${plan.name} planına dahil değil. Ücretsiz plan tek bir öğrenme dilini kapsar; Plus ile üç dil birlikte açılır.`,
                      );
                      return;
                    }
                    actions.setLanguage(language.code);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                    variant === 'dark'
                      ? selected
                        ? 'bg-white/10 text-cream'
                        : 'text-cream/75 hover:bg-white/[0.07]'
                      : selected
                        ? 'bg-ink/[0.06] text-ink'
                        : 'text-ink/75 hover:bg-ink/[0.04]',
                  )}
                >
                  <span
                    className="grid h-8 w-8 place-items-center rounded-lg text-[10px] font-bold"
                    style={{ backgroundColor: language.soft, color: language.color }}
                  >
                    {language.codeLabel}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{language.nativeName}</span>
                    <span
                      className={cn(
                        'block text-[11px]',
                        variant === 'dark' ? 'text-cream/45' : 'text-muted',
                      )}
                    >
                      {language.name}
                    </span>
                  </span>
                  {selected && <Icon name="check" size={16} className="text-teal" />}
                  {locked && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold',
                        variant === 'dark'
                          ? 'bg-coral/20 text-coral'
                          : 'bg-coral-soft text-[#b9462d]',
                      )}
                    >
                      <Icon name="lock" size={10} />
                      Plus
                    </span>
                  )}
                </button>
              );
            })}
            {state.session && state.session.step !== 'done' && (
              <p
                className={cn(
                  'px-3 pb-1 pt-2 text-[10px] leading-relaxed',
                  variant === 'dark' ? 'text-cream/40' : 'text-muted',
                )}
              >
                Dil değiştirirsen açık oturum kapanır.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
