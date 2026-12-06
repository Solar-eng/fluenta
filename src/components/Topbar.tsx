import type { View } from '../types';
import { currentPlan } from '../lib/access';
import { formatTurkishDate } from '../lib/date';
import { computeStats } from '../lib/stats';
import { useApp } from '../store/appStore';
import { Icon } from './Icons';
import { LanguageSwitcher } from './LanguageSwitcher';
import { IconButton, Logo } from './ui';

const VIEW_LABELS: Record<View, string> = {
  today: 'Günlük plan',
  words: 'Kelime bankası',
  library: 'Okuma kütüphanesi',
  practice: 'Üretim pratiği',
  progress: 'İlerleme',
  plans: 'Üyelik planları',
};

export function Topbar({
  view,
  onSettings,
  onNavigate,
}: {
  view: View;
  onSettings: () => void;
  onNavigate: (view: View) => void;
}) {
  const state = useApp();
  const stats = computeStats(state);
  const plan = currentPlan(state);

  return (
    <header className="mb-6 flex items-center justify-between gap-3">
      <div className="lg:hidden">
        <Logo />
      </div>
      <div className="hidden lg:block">
        <p className="eyebrow">{VIEW_LABELS[view]}</p>
        <p className="mt-0.5 text-sm text-muted">{formatTurkishDate()}</p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate('plans')}
          className="focus-ring hidden items-center gap-1.5 rounded-full border border-coral/25 bg-coral-soft px-3 py-2 text-xs font-semibold text-[#b9462d] transition-colors hover:bg-coral-soft/70 sm:inline-flex"
          title="Üyelik planlarını gör"
        >
          <Icon name="award" size={14} />
          {plan.name}
        </button>
        <span className="hidden items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-2 text-xs font-semibold text-ink sm:inline-flex">
          <Icon name="flame" size={14} className="text-coral" />
          {stats.streak} gün
        </span>
        <LanguageSwitcher />
        <IconButton label="Ayarlar" onClick={onSettings}>
          <Icon name="settings" size={17} />
        </IconButton>
      </div>
    </header>
  );
}
