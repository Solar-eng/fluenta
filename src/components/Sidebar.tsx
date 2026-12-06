import type { View } from '../types';
import { currentPlan } from '../lib/access';
import { computeStats } from '../lib/stats';
import { useApp } from '../store/appStore';
import { Icon, type IconName } from './Icons';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo, cn } from './ui';

const NAV_ITEMS: Array<{ view: View; label: string; icon: IconName }> = [
  { view: 'today', label: 'Bugün', icon: 'sun' },
  { view: 'words', label: 'Kelimeler', icon: 'layers' },
  { view: 'library', label: 'Kütüphane', icon: 'book' },
  { view: 'practice', label: 'Pratik', icon: 'pen' },
  { view: 'progress', label: 'İlerleme', icon: 'chart' },
  { view: 'plans', label: 'Planlar', icon: 'award' },
];

export function Sidebar({
  view,
  onNavigate,
  onSettings,
}: {
  view: View;
  onNavigate: (view: View) => void;
  onSettings: () => void;
}) {
  const state = useApp();
  const stats = computeStats(state);
  const plan = currentPlan(state);
  const goal = state.settings.plan.vocab + state.settings.plan.input + state.settings.plan.production;
  const percent = goal > 0 ? Math.min(100, (stats.todayMinutes / goal) * 100) : 0;

  return (
    <aside className="fixed bottom-4 left-4 top-4 z-30 hidden w-[252px] flex-col overflow-y-auto rounded-[28px] bg-ink px-3 py-5 text-cream shadow-soft lg:flex">
      <div className="px-2">
        <Logo inverted />
        <p className="mt-3 px-1 text-[11px] leading-relaxed text-cream/45">
          Günde 30–45 dakika. Kelime, girdi, üretim.
        </p>
      </div>

      <nav className="mt-7 space-y-1" aria-label="Ana menü">
        {NAV_ITEMS.map((item) => {
          const active = view === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => onNavigate(item.view)}
              className={cn(
                'focus-ring group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition-colors',
                active ? 'bg-white/[0.1] text-cream' : 'text-cream/60 hover:bg-white/[0.05] hover:text-cream',
              )}
            >
              <span
                className={cn(
                  'grid h-8 w-8 place-items-center rounded-xl transition-colors',
                  active ? 'bg-coral text-white' : 'bg-white/[0.05] text-cream/60 group-hover:text-cream',
                )}
              >
                <Icon name={item.icon} size={17} />
              </span>
              <span className="font-medium">{item.label}</span>
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-coral" />}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 pt-8">
        <button
          type="button"
          onClick={() => onNavigate('plans')}
          className="focus-ring flex w-full items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.08]"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-coral/15 text-coral">
            <Icon name="award" size={15} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-cream/35">
              Üyelik
            </span>
            <span className="block truncate text-[12px] font-semibold text-cream">{plan.name}</span>
          </span>
          <Icon name="chevron-right" size={14} className="text-cream/35" />
        </button>

        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cream/40">
              Bugünkü hedef
            </span>
            <span className="text-[11px] font-semibold text-cream/70">
              {stats.todayMinutes}/{goal} dk
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-coral transition-all duration-700"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-cream/60">
            <Icon name="flame" size={14} className="text-coral" />
            <span>
              <span className="font-semibold text-cream">{stats.streak}</span> günlük seri
            </span>
          </div>
        </div>

        <LanguageSwitcher variant="dark" align="up" />

        <button
          type="button"
          onClick={onSettings}
          className="focus-ring flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-cream/55 transition-colors hover:bg-white/[0.05] hover:text-cream"
        >
          <Icon name="settings" size={16} />
          Ayarlar ve veri
        </button>
      </div>
    </aside>
  );
}
