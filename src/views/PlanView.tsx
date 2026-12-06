import { useState } from 'react';
import {
  COMPARISON_ROWS,
  PLANS,
  formatPrice,
  monthlyEquivalent,
  priceFor,
  yearlySaving,
  type MembershipPlan,
} from '../data/plans';
import { currentPlan } from '../lib/access';
import { actions, useApp } from '../store/appStore';
import type { BillingCycle } from '../types';
import { Icon } from '../components/Icons';
import { Badge, Button, Modal, SectionHeading, cn } from '../components/ui';

export function PlanView() {
  const state = useApp();
  const plan = currentPlan(state);
  const membership = state.settings.membership;
  const [cycle, setCycle] = useState<BillingCycle>(membership.cycle);
  const [checkout, setCheckout] = useState<MembershipPlan | null>(null);
  const [confirmFree, setConfirmFree] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const maxSaving = Math.round(
    Math.max(
      ...PLANS.filter((item) => item.monthlyPrice > 0).map(
        (item) => (1 - item.yearlyPrice / (item.monthlyPrice * 12)) * 100,
      ),
    ),
  );

  function finishCheckout(selected: MembershipPlan): void {
    actions.setMembership(selected.id, cycle);
    setCheckout(null);
    setNotice(`${selected.name} planı etkinleştirildi. Bu bir demo yükseltmedir; kart bilgisi alınmadı.`);
  }

  return (
    <div className="space-y-7 pb-4">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Üyelik · {plan.name} planı</p>
          <h1 className="mt-1 max-w-2xl font-display text-[2.2rem] leading-[1.08] tracking-tight sm:text-[2.7rem]">
            Öğrenme ritmine uygun plan.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Bugünkü döngü ücretsiz. Daha uzun oturum, üç dil ve sınırsız kelime için planını
            yükselt. İstediğin zaman iptal et.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex rounded-full border border-line bg-cream p-1">
            {(
              [
                { key: 'monthly' as const, label: 'Aylık' },
                { key: 'yearly' as const, label: 'Yıllık' },
              ]
            ).map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setCycle(option.key)}
                className={cn(
                  'focus-ring rounded-full px-4 py-1.5 text-[11px] font-semibold transition-colors',
                  cycle === option.key ? 'bg-ink text-cream' : 'text-muted hover:text-ink',
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
          <Badge tone="teal">Yıllıkta %{maxSaving} tasarruf</Badge>
        </div>
      </section>

      {notice && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-teal/20 bg-teal-soft/60 px-4 py-3 text-[12px] leading-relaxed text-[#146458]">
          <Icon name="check" size={15} className="mt-0.5 shrink-0" />
          <span className="flex-1">{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="focus-ring rounded-full p-0.5 text-[#146458]/60 hover:text-[#146458]"
            aria-label="Bildirimi kapat"
          >
            <Icon name="close" size={13} />
          </button>
        </div>
      )}

      <section className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((item) => {
          const isCurrent = item.id === plan.id;
          const isHighlight = Boolean(item.highlight);
          const isDowngrade = item.monthlyPrice === 0 && plan.monthlyPrice > 0;
          const price = priceFor(item, cycle);
          const saving = yearlySaving(item);
          return (
            <article
              key={item.id}
              className={cn(
                'relative flex flex-col overflow-hidden rounded-[28px] border p-5 transition-all sm:p-6',
                isHighlight
                  ? 'border-ink bg-ink text-cream shadow-soft'
                  : 'border-line/80 bg-cream/80',
              )}
            >
              {item.badge && (
                <span
                  className={cn(
                    'absolute right-5 top-5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em]',
                    isHighlight ? 'bg-coral text-white' : 'bg-gold-soft text-[#8d6515]',
                  )}
                >
                  {item.badge}
                </span>
              )}

              <div className="min-h-[5.5rem] pr-16">
                <h2 className="font-display text-[1.7rem] leading-none tracking-tight">{item.name}</h2>
                <p className={cn('mt-1.5 text-[11px] font-semibold', isHighlight ? 'text-coral' : 'text-teal')}>
                  {item.tagline}
                </p>
                <p
                  className={cn(
                    'mt-2 text-[11px] leading-relaxed',
                    isHighlight ? 'text-cream/55' : 'text-muted',
                  )}
                >
                  {item.description}
                </p>
              </div>

              <div
                className={cn(
                  'mt-4 border-y py-4',
                  isHighlight ? 'border-white/10' : 'border-line/70',
                )}
              >
                <div className="flex items-end gap-1.5">
                  <span className="font-display text-[2.4rem] leading-none tracking-tight">
                    {price === 0 ? '0' : formatPrice(price)}
                  </span>
                  {price > 0 && (
                    <span className={cn('pb-1 text-[11px]', isHighlight ? 'text-cream/45' : 'text-muted')}>
                      /{cycle === 'yearly' ? 'yıl' : 'ay'}
                    </span>
                  )}
                </div>
                {price > 0 && cycle === 'yearly' && (
                  <p className={cn('mt-1 text-[10px]', isHighlight ? 'text-cream/45' : 'text-muted')}>
                    Aylık {formatPrice(monthlyEquivalent(item, cycle))} · {formatPrice(saving)} tasarruf
                  </p>
                )}
                {price > 0 && cycle === 'monthly' && (
                  <p className={cn('mt-1 text-[10px]', isHighlight ? 'text-cream/40' : 'text-muted/70')}>
                    Kredi kartı veya banka kartı
                  </p>
                )}
                {price === 0 && (
                  <p className={cn('mt-1 text-[10px]', isHighlight ? 'text-cream/40' : 'text-muted/70')}>
                    Kart bilgisi gerekmez
                  </p>
                )}
              </div>

              <ul className="mt-4 flex-1 space-y-2">
                {item.features.map((feature) => (
                  <li
                    key={feature}
                    className={cn(
                      'flex items-start gap-2 text-[11px] leading-relaxed',
                      isHighlight ? 'text-cream/75' : 'text-ink/70',
                    )}
                  >
                    <Icon
                      name="check"
                      size={13}
                      className={cn('mt-0.5 shrink-0', isHighlight ? 'text-coral' : 'text-teal')}
                    />
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="mt-5">
                {isCurrent ? (
                  <Button variant={isHighlight ? 'dark' : 'soft'} className="w-full" disabled>
                    <Icon name="check" size={15} />
                    Mevcut planın
                  </Button>
                ) : isDowngrade ? (
                  <Button variant="ghost" className="w-full" onClick={() => setConfirmFree(true)}>
                    Ücretsiz plana dön
                  </Button>
                ) : (
                  <Button
                    variant={isHighlight ? 'accent' : 'primary'}
                    className="w-full"
                    onClick={() => setCheckout(item)}
                  >
                    {item.name} planına geç
                    <Icon name="arrow-right" size={15} />
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <TrustCard
          icon="check"
          title="İstediğin zaman iptal"
          text="Taahhüt yok. Plan değişikliği bir sonraki dönemde geçerli olur."
        />
        <TrustCard
          icon="eye"
          title="Şeffaf fiyat"
          text="Yıllık planda iki aya kadar tasarruf. Gizli ücret yok."
        />
        <TrustCard
          icon="target"
          title="Güvenli ödeme"
          text="Kart bilgisi uygulamada tutulmaz; ödeme sağlayıcısının sayfasında alınır."
        />
      </section>

      <section className="card p-5 sm:p-7">
        <SectionHeading
          eyebrow="Karşılaştırma"
          title="Neler dahil?"
          action={<Badge tone="neutral">Tüm planlar</Badge>}
          className="mb-4"
        />
        <div className="overflow-x-auto">
          <div className="min-w-[620px]">
            <div className="grid grid-cols-[1.5fr_repeat(3,minmax(0,1fr))] gap-2 border-b border-line/80 pb-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted/70">
                Özellik
              </span>
              {PLANS.map((item) => (
                <span
                  key={item.id}
                  className={cn(
                    'text-center text-[11px] font-bold',
                    item.id === plan.id ? 'text-coral' : 'text-ink',
                  )}
                >
                  {item.name}
                </span>
              ))}
            </div>
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[1.5fr_repeat(3,minmax(0,1fr))] gap-2 border-b border-line/50 py-2.5 last:border-0"
              >
                <span className="text-[11px] text-ink/70">{row.label}</span>
                {PLANS.map((item) => (
                  <span
                    key={item.id}
                    className={cn(
                      'text-center text-[11px] font-medium',
                      item.id === plan.id ? 'text-ink' : 'text-muted',
                    )}
                  >
                    {row.values[item.id]}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-gold/20 bg-gold-soft/50 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#8d6515]">
              <Icon name="lightbulb" size={13} />
              Demo modu
            </p>
            <h2 className="mt-2 font-display text-[1.45rem] leading-tight text-[#6f4f0f]">
              Ödeme altyapısı bağlanana kadar yükseltmeler cihazında saklanır.
            </h2>
            <p className="mt-2 text-[11px] leading-relaxed text-[#8d6515]/80">
              Bu sayfa Aşama 1’dir: plan seçimi, özellik kilitleri ve demo yükseltme hazır. Gerçek
              tahsilat için iyzico, PayTR, Stripe veya Lemon Squeezy gibi bir sağlayıcı bağlanır;
              kart bilgisi hiçbir zaman Fluenta tarafından saklanmaz.
            </p>
          </div>
          <Badge tone="gold">Aşama 1 · demo</Badge>
        </div>
      </section>

      {checkout && (
        <CheckoutModal
          plan={checkout}
          cycle={cycle}
          onClose={() => setCheckout(null)}
          onConfirm={() => finishCheckout(checkout)}
        />
      )}

      {confirmFree && (
        <Modal
          title="Ücretsiz plana dön"
          subtitle="Mevcut özellikler dönem sonunda kapanır."
          size="sm"
          onClose={() => setConfirmFree(false)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmFree(false)}>
                Vazgeç
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  actions.setMembership('free', 'monthly');
                  setConfirmFree(false);
                  setNotice('Ücretsiz plana geçtin. Verilerin silinmedi; yalnızca plan limitleri geçerli.');
                }}
              >
                Ücretsize geç
              </Button>
            </div>
          }
        >
          <ul className="space-y-2 text-[12px] leading-relaxed text-muted">
            <li>• Günde 30 dakika ve tek öğrenme dili.</li>
            <li>• 10 özel kelime sınırı.</li>
            <li>• Sesli dikte ve 7 günden uzun geçmiş kapanır.</li>
          </ul>
          <p className="mt-3 text-[11px] leading-relaxed text-muted">
            Kelime geçmişin, oturumların ve üretimlerin korunur. Dilediğin zaman yeniden
            yükseltebilirsin.
          </p>
        </Modal>
      )}
    </div>
  );
}

function TrustCard({
  icon,
  title,
  text,
}: {
  icon: 'check' | 'eye' | 'target';
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line/80 bg-cream/70 p-4">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-soft text-[#146458]">
        <Icon name={icon} size={16} />
      </span>
      <div>
        <p className="text-[12px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{text}</p>
      </div>
    </div>
  );
}

function CheckoutModal({
  plan,
  cycle,
  onClose,
  onConfirm,
}: {
  plan: MembershipPlan;
  cycle: BillingCycle;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const price = priceFor(plan, cycle);
  const saving = yearlySaving(plan);

  return (
    <Modal
      title={`${plan.name} planına geç`}
      subtitle="Demo yükseltme · kart bilgisi istenmez."
      size="sm"
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Vazgeç
          </Button>
          <Button variant="accent" size="sm" onClick={onConfirm}>
            <Icon name="sparkles" size={14} />
            Demoyu etkinleştir
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-ink p-4 text-cream">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/40">
                {plan.name} · {cycle === 'yearly' ? 'Yıllık' : 'Aylık'}
              </p>
              <p className="mt-1 text-[11px] text-cream/60">{plan.tagline}</p>
            </div>
            <p className="font-display text-[1.9rem] leading-none">{formatPrice(price)}</p>
          </div>
          {cycle === 'yearly' && saving > 0 && (
            <p className="mt-2 text-[10px] text-coral">
              {formatPrice(saving)} tasarruf · aylık {formatPrice(monthlyEquivalent(plan, cycle))}
            </p>
          )}
        </div>

        <ul className="space-y-1.5">
          {plan.features.slice(0, 5).map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-[11px] leading-relaxed text-ink/70">
              <Icon name="check" size={12} className="mt-0.5 shrink-0 text-teal" />
              {feature}
            </li>
          ))}
        </ul>

        <div className="rounded-xl border border-gold/25 bg-gold-soft/50 px-3 py-2.5 text-[10px] leading-relaxed text-[#7e5a10]">
          <strong>Neden demo?</strong> Bu sürümde ödeme sağlayıcısı bağlı değil. “Demoyu
          etkinleştir” planı cihazında açar; hiçbir ücret alınmaz. Gerçek ödemede bu adım
          sağlayıcının güvenli sayfasına yönlendirir.
        </div>
      </div>
    </Modal>
  );
}
