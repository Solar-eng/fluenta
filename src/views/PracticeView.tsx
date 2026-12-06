import { useState } from 'react';
import { LANGUAGES } from '../data/languages';
import { promptsFor } from '../data/prompts';
import { dayOfYear, formatDateTime } from '../lib/date';
import { speak } from '../lib/speech';
import { actions, useApp } from '../store/appStore';
import { WritingPad } from '../components/WritingPad';
import { Icon } from '../components/Icons';
import { Badge, Button, LanguageChip, SectionHeading, Toast, cn } from '../components/ui';

type Scope = 'language' | 'all';

export function PracticeView() {
  const state = useApp();
  const language = LANGUAGES[state.settings.language];
  const prompts = promptsFor(language.code);
  const [promptId, setPromptId] = useState<string>('daily');
  const [draft, setDraft] = useState('');
  const [scope, setScope] = useState<Scope>('language');
  const [toast, setToast] = useState<string | null>(null);

  const dailyPrompt = prompts.length > 0 ? prompts[dayOfYear() % prompts.length] : null;
  const prompt = promptId === 'daily' ? dailyPrompt : promptId === 'free' ? null : prompts.find((item) => item.id === promptId) ?? dailyPrompt;
  const isFree = promptId === 'free';
  const languageEntries = state.productions.filter((entry) => entry.language === language.code);
  const entries = scope === 'language' ? languageEntries : state.productions;
  const weekAgo = Date.now() - 7 * 86400000;
  const weekly = languageEntries.filter((entry) => entry.createdAt >= weekAgo).length;
  const canSave = draft.trim().length >= 10;

  function save(): void {
    if (!canSave) return;
    actions.saveProduction({
      text: draft,
      promptId: prompt?.id ?? 'free',
      prompt: prompt?.prompt ?? 'Serbest yazma',
      source: 'free',
    });
    setDraft('');
    setToast('Pratik kaydedildi.');
  }

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{language.name} · Aktif üretim</p>
          <h1 className="mt-1 font-display text-[2.2rem] leading-tight tracking-tight sm:text-[2.7rem]">
            Pratik atölyesi
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Kısa bir görev seç, kendi cümlelerinle yaz veya mikrofonla anlat. Kullanılan kelime
            kalıcı olur.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LanguageChip language={language} showName />
          <Badge tone="gold">
            <Icon name="pen" size={12} />
            Bu hafta {weekly}
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="card p-5 sm:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Görev seç</p>
              <p className="mt-1 text-sm text-muted">
                İstersen günün görevini kullan, istersen serbest yaz.
              </p>
            </div>
            <Badge tone="neutral">{prompts.length + 1} seçenek</Badge>
          </div>

          <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setPromptId('daily')}
              className={cn(
                'focus-ring shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors',
                promptId === 'daily'
                  ? 'border-ink bg-ink text-cream'
                  : 'border-line bg-cream text-muted hover:text-ink',
              )}
            >
              <Icon name="sparkles" size={12} className="mr-1 inline" />
              Günün görevi
            </button>
            {prompts.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setPromptId(entry.id)}
                className={cn(
                  'focus-ring shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors',
                  promptId === entry.id
                    ? 'border-ink bg-ink text-cream'
                    : 'border-line bg-cream text-muted hover:text-ink',
                )}
              >
                {entry.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPromptId('free')}
              className={cn(
                'focus-ring shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors',
                isFree
                  ? 'border-ink bg-ink text-cream'
                  : 'border-line bg-cream text-muted hover:text-ink',
              )}
            >
              Serbest
            </button>
          </div>

          <WritingPad
            language={language}
            prompt={isFree ? null : prompt}
            value={draft}
            onChange={setDraft}
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-muted">
              {canSave
                ? 'Yazdıkların cihazında saklanır. İstediğin zaman geri dön.'
                : 'Kaydetmek için birkaç cümle yaz.'}
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setDraft('')}
                disabled={!draft}
              >
                Temizle
              </Button>
              <Button size="sm" onClick={save} disabled={!canSave}>
                <Icon name="bookmark" size={14} />
                Pratiği kaydet
              </Button>
            </div>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="rounded-3xl border border-line/80 bg-cream/70 p-4 sm:p-5">
            <p className="eyebrow">Bu dilde</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-paper/70 p-3">
                <p className="font-display text-2xl leading-none">{languageEntries.length}</p>
                <p className="mt-1 text-[10px] text-muted">toplam üretim</p>
              </div>
              <div className="rounded-2xl bg-paper/70 p-3">
                <p className="font-display text-2xl leading-none">{weekly}</p>
                <p className="mt-1 text-[10px] text-muted">bu hafta</p>
              </div>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-muted">
              Düzenli üretim, pasif kelimeleri aktif hale getirir. Mükemmel cümle beklemek yerine
              bugün bir cümle yaz.
            </p>
          </div>

          <div className="rounded-3xl border border-gold/20 bg-gold-soft/50 p-4 sm:p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8d6515]">
              <Icon name="lightbulb" size={14} />
              Mini formül
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-[#6f4f0f]/80">
              <strong>Kim + ne yaptı + ne zaman?</strong>
              <br />
              “Ben bugün kafede bir arkadaşımla kahve içtim.”
            </p>
            <p className="mt-2 text-[10px] leading-relaxed text-[#8d6515]/70">
              Bu üç parçayı hedef dilde kurmak, günlük konuşmanın temelini oluşturur.
            </p>
          </div>

          <button
            type="button"
            onClick={() => speak(dailyPrompt?.prompt ?? 'Free writing', language.code, state.settings.ttsRate)}
            className="focus-ring flex w-full items-center justify-between gap-2 rounded-2xl border border-line/80 bg-cream/60 px-4 py-3 text-left text-[11px] font-semibold text-muted transition-colors hover:bg-cream hover:text-ink"
          >
            <span className="flex items-center gap-2">
              <Icon name="volume" size={14} className="text-coral" />
              Günün görevini dinle
            </span>
            <Icon name="arrow-right" size={13} />
          </button>
        </aside>
      </div>

      <section>
        <SectionHeading
          eyebrow="Üretim arşivi"
          title="Yazdıkların"
          action={
            <div className="flex rounded-full border border-line bg-cream p-0.5">
              {(
                [
                  { key: 'language' as Scope, label: 'Bu dil' },
                  { key: 'all' as Scope, label: 'Tümü' },
                ]
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setScope(item.key)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-[10px] font-semibold transition-colors',
                    scope === item.key ? 'bg-ink text-cream' : 'text-muted hover:text-ink',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          }
        />

        {entries.length === 0 ? (
          <div className="card p-8 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-paper text-muted">
              <Icon name="pen" size={20} />
            </span>
            <h3 className="mt-3 font-display text-2xl">İlk cümlen burada başlar</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              Yukarıdaki görevlerden birini seç ve kısa bir metin yaz. Kaydettiğin her pratik
              burada birikecek.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {entries.map((entry) => {
              const entryLanguage = LANGUAGES[entry.language];
              return (
                <article key={entry.id} className="card flex flex-col p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <LanguageChip language={entryLanguage} size="sm" />
                      <Badge tone={entry.source === 'session' ? 'coral' : 'neutral'}>
                        {entry.source === 'session' ? 'Oturum' : 'Serbest'}
                      </Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => actions.deleteProduction(entry.id)}
                      className="focus-ring grid h-7 w-7 place-items-center rounded-full text-muted/60 transition-colors hover:bg-red-50 hover:text-red-600"
                      aria-label="Bu pratiği sil"
                      title="Sil"
                    >
                      <Icon name="trash" size={13} />
                    </button>
                  </div>
                  <p className="mt-3 line-clamp-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted/70">
                    {entry.prompt}
                  </p>
                  <p
                    className="mt-1.5 whitespace-pre-wrap text-[13px] leading-relaxed text-ink/80"
                    lang={entry.language}
                  >
                    {entry.text}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <span className="text-[10px] text-muted">{formatDateTime(entry.createdAt)}</span>
                    <button
                      type="button"
                      onClick={() => speak(entry.text, entry.language, state.settings.ttsRate)}
                      className="focus-ring inline-flex items-center gap-1 text-[10px] font-semibold text-muted hover:text-coral"
                    >
                      <Icon name="volume" size={12} />
                      Dinle
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
