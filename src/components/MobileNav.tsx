import type { View } from '../types';
import { Icon, type IconName } from './Icons';
import { cn } from './ui';

const ITEMS: Array<{ view: View; label: string; icon: IconName }> = [
  { view: 'today', label: 'Bugün', icon: 'sun' },
  { view: 'words', label: 'Kelimeler', icon: 'layers' },
  { view: 'library', label: 'Okuma', icon: 'book' },
  { view: 'practice', label: 'Pratik', icon: 'pen' },
  { view: 'progress', label: 'İlerleme', icon: 'chart' },
  { view: 'plans', label: 'Planlar', icon: 'award' },
];

export function MobileNav({
  view,
  onNavigate,
}: {
  view: View;
  onNavigate: (view: View) => void;
}) {
  return (
    <nav
      aria-label="Mobil menü"
      className="fixed bottom-3 left-3 right-3 z-30 flex items-center justify-between rounded-[22px] border border-white/10 bg-ink px-1.5 py-1.5 text-cream shadow-soft lg:hidden"
    >
      {ITEMS.map((item) => {
        const active = view === item.view;
        return (
          <button
            key={item.view}
            type="button"
            onClick={() => onNavigate(item.view)}
            className={cn(
              'focus-ring flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[10px] font-medium transition-colors',
              active ? 'bg-white/[0.1] text-cream' : 'text-cream/50',
            )}
          >
            <Icon name={item.icon} size={18} className={active ? 'text-coral' : ''} />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
