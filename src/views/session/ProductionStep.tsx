import { useState } from 'react';
import { LANGUAGES } from '../../data/languages';
import { promptsFor } from '../../data/prompts';
import { allVocabFor } from '../../data/seed';
import { dayOfYear } from '../../lib/date';
import { actions, useApp } from '../../store/appStore';
import type { SessionState } from '../../types';
import { WritingPad } from '../../components/WritingPad';
import { Icon } from '../../components/Icons';
import { Badge, Button, ProgressBar, Toast, cn } from '../../components/ui';

export function ProductionStep({
  session,
  targetMinutes,
}: {
  session: SessionState;
  targetMinutes: number;
}) {
  const state = useApp();
  const language = LANGUAGES[session.language];
  const prompts = promptsFor(session.language);
  const [promptIndex, setPromptIndex] = useState(
    prompts.length > 0 ? dayOfYear() % prompts.length : 0,
  );
  const [savedText, setSavedText] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const prompt = prompts[promptIndex] ?? prompts[0] ?? null;
  const draft = session.draft;
  const elapsed = session.stepSeconds.production / 60;
  const percent = Math.min(100, (elapsed / Math.max(1, targetMinutes)) * 100);
  const saved = savedText !== null && savedText === draft.trim();
  const canFinish = draft.trim().length >= 10;

  const vocab = allVocabFor(session.language, state.customWords);
  const reviewedSet = new Set(session.reviewed);
  const targetWords = vocab.filter((item) => reviewedSet.has(item.id)).slice(0, 8);

  function save(showToast = true): boolean {
    const text = draft.trim();
    if (!text) return false;
    actions.saveProduction({
      text,
      promptId: prompt?.id ?? 'session-free',
      prompt: prompt?.prompt ?? 'Serbest üretim',
      source: 'session',
    });
    setSavedText(text);
    if (showToast) setToast('Üretimin kaydedildi.');
    return true;
  }

  function finish(): void {
    if (!canFinish) return;
    if (!saved) save(false);
    actions.advanceStep();
  }

  function nextPrompt(): void {
    if (prompts.length <= 1) return;
    setPromptIndex((index) => (index + 1) % prompts.length);
    setSavedText(null);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="card p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Aktif üretim · {language.name}</p>
              <h2 className="mt-1 font-display text-[1.7rem] leading-tight tracking-tight">
                Kendi cümlelerinle anlat.
              </h2>
            </div>
            <Button size="sm" variant="soft" onClick={nextPrompt} disabled={prompts.length <= 1}>
              <Icon name="rotate" size={14} />
              Başka görev
            </Button>
          </div>

          <WritingPad
            language={language}
            prompt={prompt}
            value={draft}
            onChange={(value) => actions.setDraft(value)}
            targetWords={targetWords}
            checklist
          />
        </div>

        <aside className="space-y-3">
          <div className="card p-4 sm:p-5">
            <p className="eyebrow">Üretim hedefi</p>
            <p className="mt-2 font-display text-4xl leading-none">
              {targetMinutes}
              <span className="ml-1 text-xs font-sans font-medium text-muted">dk</span>
            </p>
            <ProgressBar value={percent} tone="gold" className="mt-3 h-1.5" />
            <p className="mt-2 text-[10px] text-muted">
              {Math.round(elapsed)} dk aktif yazma / konuşma
            </p>
            <div className="mt-3 flex items-center gap-1.5">
              {saved ? (
                <Badge tone="teal">
                  <Icon name="check" size={11} /> Kaydedildi
                </Badge>
              ) : (
                <Badge tone="neutral">Taslak otomatik saklanır</Badge>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-line/80 bg-cream/60 p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <Icon name="lightbulb" size={14} className="text-gold" />
              Üretim ipuçları
            </p>
            <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-muted">
              <li>• Kısa cümlelerle başla; sonra bağlaçlarla birleştir.</li>
              <li>• Bilmediğin kelimeyi Türkçe bırakabilirsin, akışı bozma.</li>
              <li>• Mikrofonla sesli yanıt verip metne dönüştürebilirsin.</li>
              <li>• Bitince “Oku” ile kendi yazdığını dinle.</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-gold-soft/60 p-4">
            <p className="font-display text-[15px] leading-snug text-[#6f4f0f]">
              “Mükemmel değil, anlaşılır ol.”
            </p>
            <p className="mt-1.5 text-[10px] leading-relaxed text-[#8d6515]/75">
              Hata yapmak öğrenmenin parçası. Bugün ürettiğin her cümle yarın daha kolay gelecek.
            </p>
          </div>
        </aside>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 bg-cream/60 px-4 py-3">
        <p className={cn('text-[11px]', saved ? 'text-teal' : 'text-muted')}>
          {saved
            ? 'Üretimin kaydedildi. Oturumu tamamlayabilirsin.'
            : draft.trim().length < 10
              ? 'Birkaç cümle yazınca oturumu tamamlayabilirsin.'
              : 'Taslağını kaydet veya doğrudan oturumu tamamla.'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {!saved && (
            <Button size="sm" variant="soft" onClick={() => save(true)} disabled={!canFinish}>
              <Icon name="bookmark" size={14} />
              Taslağı kaydet
            </Button>
          )}
          <Button onClick={finish} disabled={!canFinish}>
            Kaydet ve oturumu tamamla
            <Icon name="check" size={16} />
          </Button>
        </div>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
