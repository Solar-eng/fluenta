import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { PLAN_MAP, formatPrice, priceFor } from '../data/plans';
import { currentPlan, nextPlanId } from '../lib/access';
import { useApp } from '../store/appStore';
import type { View } from '../types';
import { Icon } from './Icons';
import { Badge, Button, Modal } from './ui';

interface UpgradeContextValue {
  promptUpgrade: (reason?: string) => void;
}

const UpgradeContext = createContext<UpgradeContextValue>({ promptUpgrade: () => {} });

export function UpgradeProvider({
  children,
  onNavigate,
}: {
  children: ReactNode;
  onNavigate: (view: View) => void;
}) {
  const state = useApp();
  const [reason, setReason] = useState<string | null>(null);
  const plan = currentPlan(state);
  const nextId = nextPlanId(plan.id);
  const nextPlan = nextId ? PLAN_MAP[nextId] : null;
  const value = useMemo<UpgradeContextValue>(
    () => ({ promptUpgrade: (message) => setReason(message ?? 'Bu özellik ücretli planda açılır.') }),
    [],
  );

  return (
    <UpgradeContext.Provider value={value}>
      {children}
      {reason !== null && (
        <Modal
          title="Planını yükselt"
          subtitle="Bu özellik mevcut planına dahil değil."
          size="sm"
          onClose={() => setReason(null)}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={() => setReason(null)}>
                Şimdilik devam et
              </Button>
              <Button
                size="sm"
                variant="accent"
                onClick={() => {
                  setReason(null);
                  onNavigate('plans');
                }}
              >
                Planları gör
                <Icon name="arrow-right" size={15} />
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-coral/20 bg-coral-soft/50 p-4">
              <Badge tone="coral">
                <Icon name="sparkles" size={12} />
                {plan.name} planındasın
              </Badge>
              <p className="mt-2.5 text-sm leading-relaxed text-ink/80">{reason}</p>
            </div>

            {nextPlan && (
              <div className="rounded-2xl border border-line/80 bg-paper/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">{nextPlan.name} planında</p>
                  <span className="text-[11px] font-semibold text-muted">
                    {formatPrice(priceFor(nextPlan, state.settings.membership.cycle))}
                    <span className="font-normal">
                      /{state.settings.membership.cycle === 'yearly' ? 'yıl' : 'ay'}
                    </span>
                  </span>
                </div>
                <ul className="mt-2.5 space-y-1.5">
                  {nextPlan.features.slice(0, 4).map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-[11px] leading-relaxed text-ink/70">
                      <Icon name="check" size={12} className="mt-0.5 shrink-0 text-teal" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-center text-[10px] leading-relaxed text-muted">
              Demo modunda yükseltme kart bilgisi istemez. Gerçek ödeme sağlayıcısı bağlandığında
              bu adım güvenli ödeme sayfasına yönlendirir.
            </p>
          </div>
        </Modal>
      )}
    </UpgradeContext.Provider>
  );
}

export function useUpgrade(): UpgradeContextValue {
  return useContext(UpgradeContext);
}
