import { useState } from 'react';
import { LANGUAGES } from '../data/languages';
import { PLAN_MAP, SESSION_PRESETS } from '../data/plans';
import { canUseSessionPlan, currentLimits, currentPlan } from '../lib/access';
import { speak } from '../lib/speech';
import { actions, useApp } from '../store/appStore';
import type { SessionPlan } from '../types';
import { Icon } from './Icons';
import { Badge, Button, Modal, cn } from './ui';
import { useUpgrade } from './UpgradeGate';

function samePlan(a: SessionPlan, b: SessionPlan): boolean {
  return a.vocab === b.vocab && a.input === b.input && a.production === b.production;
}

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const state = useApp();
  const { promptUpgrade } = useUpgrade();
  const [confirmReset, setConfirmReset] = useState(false);
  const language = LANGUAGES[state.settings.language];
  const plan = currentPlan(state);
  const limits = currentLimits(state);
  const planTotal =
    state.settings.plan.vocab + state.settings.plan.input + state.settings.plan.production;

  return (
    <Modal
      title="Ayarlar"
      subtitle="Günlük döngünü kendine göre ayarla. Veriler tarayıcında kalır."
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-muted">
            {language.name} · {planTotal} dk / gün
          </span>
          <Button size="sm" onClick={onClose}>
            Tamam
          </Button>
        </div>
      }
    >
      <div className="space-y-7">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Oturum uzunluğu</h3>
            <Badge tone="neutral">{planTotal} dakika</Badge>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SESSION_PRESETS.map((preset) => {
              const active = samePlan(state.settings.plan, preset.plan);
              const locked = !canUseSessionPlan(state, preset.plan);
              const requiredPlan = PLAN_MAP[preset.minPlan].name;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    if (locked) {
                      promptUpgrade(
                        `${preset.minutes} dakikalık oturum ${requiredPlan} planında açılır. Mevcut planın günde ${limits.dailyMinutes ?? preset.minutes} dakika içeriyor.`,
                      );
                      return;
                    }
                    actions.setPlan(preset.plan);
                  }}
                  className={cn(
                    'focus-ring relative rounded-2xl border p-3 text-left transition-all',
                    active
                      ? 'border-ink bg-ink text-cream'
                      : locked
                        ? 'border-line/70 bg-paper/50 hover:border-coral/30'
                        : 'border-line bg-cream hover:border-ink/25 hover:bg-white',
                  )}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span className="block font-display text-xl leading-none">{preset.label}</span>
                    {locked && (
                      <Icon
                        name="lock"
                        size={12}
                        className={active ? 'text-cream/40' : 'text-muted/60'}
                      />
                    )}
                  </span>
                  <span
                    className={cn(
                      'mt-1.5 block text-[10px] leading-relaxed',
                      active ? 'text-cream/55' : locked ? 'text-muted/60' : 'text-muted',
                    )}
                  >
                    {preset.plan.vocab} + {preset.plan.input} + {preset.plan.production} dk
                  </span>
                  {locked && (
                    <span className="mt-1 block text-[9px] font-semibold text-coral">
                      {requiredPlan} ile
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Kelime + anlaşılır girdi + aktif üretim. {plan.name} planında günde{' '}
            {limits.dailyMinutes === null ? 'sınırsız' : `${limits.dailyMinutes} dakika`} kullanabilirsin.
          </p>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Ses hızı</h3>
            <Badge tone="neutral">{state.settings.ttsRate.toFixed(2)}×</Badge>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-cream p-3.5">
            <span className="text-[11px] text-muted">Yavaş</span>
            <input
              type="range"
              min={0.6}
              max={1.3}
              step={0.05}
              value={state.settings.ttsRate}
              onChange={(event) => actions.setTtsRate(Number(event.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#ec6a4b]"
              aria-label="Metin okuma hızı"
            />
            <span className="text-[11px] text-muted">Hızlı</span>
            <Button
              size="sm"
              variant="soft"
              onClick={() => speak(language.greeting, language.code, state.settings.ttsRate)}
              className="ml-1"
            >
              <Icon name="volume" size={14} />
              Dene
            </Button>
          </div>
          <p className="mt-2 text-[11px] text-muted">
            Seslendirme tarayıcının Web Speech API’sini kullanır. Cihazında yüklü olan dil sesi
            seçilir.
          </p>
        </section>

        <section className="rounded-2xl border border-red-200/70 bg-red-50/50 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-red-800">Verileri sıfırla</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-red-700/70">
                Tüm kelime geçmişi, seri ve üretim kayıtları silinir. Bu işlem geri alınamaz.
              </p>
            </div>
            <Icon name="trash" size={18} className="shrink-0 text-red-500" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {!confirmReset ? (
              <Button size="sm" variant="danger" onClick={() => setConfirmReset(true)}>
                Sıfırlama seçeneklerini aç
              </Button>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    actions.resetAll();
                    onClose();
                  }}
                >
                  Evet, her şeyi sil
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
                  Vazgeç
                </Button>
              </>
            )}
          </div>
        </section>

        <p className="text-center text-[10px] text-muted/70">
          Fluenta v1.0 · LocalStorage adaptörü · Veri modeli veritabanına taşınmaya hazır
        </p>
      </div>
    </Modal>
  );
}
