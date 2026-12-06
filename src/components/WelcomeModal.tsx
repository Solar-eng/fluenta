import { actions } from '../store/appStore';
import { Icon, type IconName } from './Icons';
import { Badge, Button, Logo, Modal } from './ui';

const STEPS: Array<{ icon: IconName; title: string; text: string }> = [
  {
    icon: 'layers',
    title: 'Kelime + kalıp',
    text: 'Yüksek frekanslı kelimeleri cümle içinde öğren, aralıklı tekrarla kalıcı hale getir.',
  },
  {
    icon: 'headphones',
    title: 'Anlaşılır girdi',
    text: 'Seviyene uygun kısa metinleri oku ve dinle; bilmediğin kelimeye dokunup listene ekle.',
  },
  {
    icon: 'pen',
    title: 'Aktif üretim',
    text: 'Her gün küçük bir görevle yaz veya konuş. Öğrendiğini kullanmadan akıcılık olmaz.',
  },
];

export function WelcomeModal({ onClose }: { onClose: () => void }) {
  function start(): void {
    actions.markOnboarded();
    onClose();
  }

  return (
    <Modal
      title="Fluenta’ya hoş geldin"
      subtitle="Günde 30–45 dakika. Üç adım. Tek bir günlük döngü."
      onClose={start}
      size="md"
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-muted">İlk oturumun yaklaşık 30 dakika sürer.</span>
          <Button onClick={start}>
            Günlük planımı aç
            <Icon name="arrow-right" size={16} />
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Logo />
          <Badge tone="coral">SM-2 esinli tekrar</Badge>
        </div>
        <p className="text-sm leading-relaxed text-ink/75">
          Fluenta, dil öğrenmeyi kısa ve sürdürülebilir bir günlük ritme çevirir. Her oturum
          kelimeyle başlar, anlaşılır bir metinle devam eder ve kendi cümlelerinle biter.
        </p>

        <div className="space-y-2.5">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              className="flex items-start gap-3 rounded-2xl border border-line/80 bg-paper/55 p-3.5"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cream text-coral">
                <Icon name={step.icon} size={18} />
              </span>
              <div>
                <p className="text-sm font-semibold">
                  <span className="mr-1.5 text-[10px] font-bold text-muted">0{index + 1}</span>
                  {step.title}
                </p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{step.text}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="rounded-xl bg-gold-soft/60 px-3 py-2.5 text-[11px] leading-relaxed text-[#7e5a10]">
          İpucu: Seri, günde en az 10 dakika çalıştığında devam eder. Bıraktığın yerden devam
          edebilirsin; tekrar tarihleri otomatik planlanır.
        </p>
      </div>
    </Modal>
  );
}
