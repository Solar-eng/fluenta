import { LANGUAGES } from '../data/languages';
import { textsFor } from '../data/seed';
import { useApp } from '../store/appStore';
import type { ReadingText } from '../types';
import { Icon } from '../components/Icons';
import { Badge, Button, SectionHeading } from '../components/ui';

export function LibraryView({ onOpenText }: { onOpenText: (text: ReadingText) => void }) {
  const state = useApp();
  const language = LANGUAGES[state.settings.language];
  const texts = textsFor(language.code);
  const totalMinutes = texts.reduce((sum, text) => sum + text.minutes, 0);

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{language.name} · Anlaşılır girdi</p>
          <h1 className="mt-1 font-display text-[2.2rem] leading-tight tracking-tight sm:text-[2.7rem]">
            Okuma kütüphanesi
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Seviyene yakın, kısa ve ilgi çekici metinler. Bilmediğin kelimeye dokun, bağlamda öğren.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">
            <Icon name="book" size={12} />
            {texts.length} metin
          </Badge>
          <Badge tone="neutral">
            <Icon name="clock" size={12} />
            ~{totalMinutes} dk
          </Badge>
          <Badge tone="teal">{language.nativeName}</Badge>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {texts.map((text, index) => (
          <article
            key={text.id}
            className="card group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-soft"
          >
            <div
              className="relative h-32 overflow-hidden p-4"
              style={{ backgroundColor: language.soft }}
            >
              <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/30 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-10 left-10 h-24 w-24 rounded-full bg-white/20 blur-xl" />
              <span
                className="absolute bottom-1 right-3 select-none font-display text-[5.5rem] leading-none opacity-15"
                style={{ color: language.color }}
              >
                {language.greeting.slice(0, 2)}
              </span>
              <div className="relative flex items-center justify-between">
                <Badge tone="neutral" className="bg-white/70">
                  Metin 0{index + 1}
                </Badge>
                <Badge tone="teal" className="bg-white/70">
                  {text.level}
                </Badge>
              </div>
              <p className="relative mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/45">
                {text.minutes} dakika · {Object.keys(text.glossary).length} sözlük
              </p>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <h2 className="font-display text-[1.55rem] leading-tight tracking-tight">{text.title}</h2>
              <p className="mt-1 text-[11px] font-medium text-muted">{text.titleTr}</p>
              <p className="mt-3 text-[12px] leading-relaxed text-muted">{text.summary}</p>

              <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                <button
                  type="button"
                  onClick={() => onOpenText(text)}
                  className="focus-ring inline-flex items-center gap-1 text-[11px] font-semibold text-ink/70 transition-colors hover:text-ink"
                >
                  <Icon name="eye" size={13} />
                  Önizleme
                </button>
                <Button size="sm" variant="soft" onClick={() => onOpenText(text)}>
                  Metni oku
                  <Icon name="arrow-right" size={14} />
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {texts.length === 0 && (
        <div className="card p-10 text-center">
          <p className="text-sm text-muted">Bu dil için henüz metin yok.</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-3xl border border-line/80 bg-cream/60 p-5 sm:p-6">
          <SectionHeading eyebrow="Okuma rutini" title="Anlaşılır girdiyi verimli kullan" className="mb-3" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Tip icon="headphones" title="Önce dinle" text="Metni bir kez sesli dinle; ritmi ve tonlamayı yakala." />
            <Tip icon="book" title="Sonra oku" text="Bilmediğin kelimelere takılmadan anlamı tahmin et." />
            <Tip icon="eye" title="Kelimeye dokun" text="Anlamı gör, örnek cümleyi incele ve listene ekle." />
            <Tip icon="target" title="Soruyu yanıtla" text="Anlama sorusuyla gerçekten anladığını kontrol et." />
          </div>
        </div>

        <div
          className="relative overflow-hidden rounded-3xl p-6 text-ink"
          style={{ backgroundColor: language.soft }}
        >
          <div className="pointer-events-none absolute -bottom-16 -right-10 h-44 w-44 rounded-full bg-white/35 blur-2xl" />
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/40">
            Günün hatırlatması
          </p>
          <p className="mt-3 max-w-xs font-display text-[1.55rem] leading-snug">
            Anlamadığın her kelime bir fırsat; bağlam onu kalıcı yapar.
          </p>
          <p className="mt-3 max-w-xs text-[11px] leading-relaxed text-ink/55">
            Metinleri hızlıca bitirmek yerine bir tanesini iyice çalış. Aynı metne geri dönmek
            öğrenmeyi güçlendirir.
          </p>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {['Bağlam', 'Tekrar', 'Dinleme', 'Not alma'].map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-white/55 px-2.5 py-1 text-[10px] font-semibold text-ink/60"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Tip({
  icon,
  title,
  text,
}: {
  icon: 'headphones' | 'book' | 'eye' | 'target';
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl bg-paper/60 p-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-cream text-teal">
        <Icon name={icon} size={14} />
      </span>
      <div>
        <p className="text-[11px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{text}</p>
      </div>
    </div>
  );
}
