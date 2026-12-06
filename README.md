# Fluenta

Günde 30–45 dakikalık, üç adımlı odaklı dil öğrenme döngüsü.

Fluenta; yüksek frekanslı kelime/kalıpları aralıklı tekrarla (SM-2 esinli), seviyeye
uygun kısa metinlerle anlaşılır girdi sağlayarak ve her gün küçük bir üretim göreviyle
aktif kullanımı teşvik ederek çalışır. Arayüz Türkçe, öğrenilen diller İngilizce,
İspanyolca ve Japonca'dır.

## Özellikler

- **Günlük döngü:** Kelime (varsayılan 15 dk) → Anlaşılır girdi (15 dk) → Aktif üretim (10 dk).
- **Akıllı tekrar:** `Biliyorum / Zor / Tekrar Et` değerlendirmeleriyle kart bazlı aralık planlama.
- **Tıklanabilir okuma:** Metindeki kelimelere dokun; anlam, okunuş, bağlam cümlesi ve TTS.
- **Kelime bankası:** Arama, durum filtreleri, özel kelime ekleme ve telaffuz.
- **Üretim atölyesi:** Günlük görevler, serbest yazma, sesli dikte ve kendi metnini dinleme.
- **İlerleme paneli:** Seri, günlük/toplam süre, plana göre geçmiş grafiği, tekrar dağılımı, dil bazında ilerleme.
- **Üyelik:** Ücretsiz / Plus / Pro planları, plan sayfası, özellik kilitleri ve demo yükseltme akışı.
- **Kalıcılık:** Tüm veriler `localStorage` içinde; veri katmanı veritabanına taşınacak şekilde ayrılmıştır.
- **Erişilebilirlik:** Klavye odak halkaları, `aria-label`'lar, azaltılmış hareket desteği.

## Kurulum

Gereksinim: **Node.js 20+** (proje Node 26 ile geliştirildi) ve npm.

```bash
cd fluenta
npm install
npm run dev
```

Varsayılan adres: <http://localhost:5173>

### Komutlar

| Komut              | Açıklama                                      |
| ------------------ | --------------------------------------------- |
| `npm run dev`      | Geliştirme sunucusu (Vite, HMR)               |
| `npm run build`    | Tip kontrolü + üretim derlemesi (`dist/`)     |
| `npm run preview`  | Üretim derlemesini yerel olarak sunma         |
| `npm run typecheck`| Yalnızca TypeScript tip kontrolü              |

## Günlük akış

1. **Kelime ve kalıp:** Vadesi gelen kartlar (en fazla 8) + yeni kartlarla toplam 12 kartlık
   kuyruk. Kart önce hatırlanır, sonra anlam/çeviri açılır ve üç seviyeden biri seçilir.
   “Tekrar Et” kartı üç kart sonra yeniden kuyruğa alır.
2. **Anlaşılır girdi:** Günün metni seçilir; okunur, dinlenir, bilinmeyen kelimeye dokunulur
   ve istenirse kelime bankasına eklenir. Sonunda anlama sorusu yanıtlanır.
3. **Aktif üretim:** Günün görevine göre yazılır veya mikrofonla anlatılır. Taslak otomatik
   saklanır; kaydedilince oturum tamamlanır.

Oturum süresi ayarlardan seçilir: **30 dk** (10/12/8) ücretsiz planda; **40 dk** (15/15/10)
ve **45 dk** (17/18/10) Plus ve üzerinde; **60 dk** (22/22/16) Pro'da. Varsayılan, ücretsiz
planın 30 dakikalık oturumudur. Seri, günde en az 10 dakika veya tamamlanmış bir oturumla
ilerler.

## Mimari

```
fluenta/
├─ src/
│  ├─ App.tsx                 # Kabuk: görünüm yönlendirme, modallar, oturum katmanı
│  ├─ main.tsx                # React kökü
│  ├─ index.css               # Tailwind katmanları + tipografi/token stilleri
│  ├─ types.ts                # Tüm alan modelleri (tek kaynak)
│  ├─ data/
│  │  ├─ languages.ts         # Dil meta verisi (ad, renk, selamlama, ses kodu)
│  │  ├─ plans.ts             # Planlar, fiyatlar, limitler, karşılaştırma, oturum presetleri
│  │  ├─ prompts.ts           # Üretim görevleri (dil başına)
│  │  └─ seed/                # en.ts, es.ts, ja.ts, index.ts — kelime + metin tohumları
│  ├─ lib/
│  │  ├─ date.ts              # Gün, seri, süre ve etiket yardımcıları
│  │  ├─ srs.ts               # Kart oluşturma, zamanlama, önizleme, durum etiketleri
│  │  ├─ stats.ts             # Seri, süre, kelime ve dil bazında istatistikler
│  │  ├─ access.ts            # Plan limitleri, özellik/dil erişim kontrolleri
│  │  ├─ text.ts              # EN/ES ifade farkındalıklı, JA en-uzun-eşleşmeli tokenizer
│  │  └─ speech.ts            # Web Speech API: TTS + dikte sarmalayıcıları
│  ├─ storage/
│  │  ├─ state.ts             # Başlangıç durumu, normalizasyon, migrasyon
│  │  └─ storage.ts           # StorageAdapter arayüzü + LocalStorage adaptörü
│  ├─ store/
│  │  └─ appStore.ts          # useSyncExternalStore tabanlı store + actions
│  ├─ components/             # Kabuk, Reader, WritingPad, modallar, UI primitifleri
│  └─ views/                  # Dashboard, Words, Library, Practice, Progress, Plan, session/*
├─ tailwind.config.js
├─ vite.config.ts
└─ package.json
```

### Durum yönetimi

- `store/appStore.ts` tek bir `AppState` tutar ve `useSyncExternalStore` ile React'e bağlanır.
- Bileşenler yalnızca `useApp()` ile okur; yazma işlemleri `actions.*` üzerinden yapılır.
- Her aksiyon yeni bir durum üretir, `saveState` ile adaptöre yazar ve abonelere haber verir.
- Oturum sayacı görünür sekmede 10 saniyede bir `actions.tick(10)` ile ilerler.

### Kalıcılık ve veritabanına geçiş

`storage/storage.ts` içindeki `StorageAdapter` yalnızca üç metot ister:

```ts
interface StorageAdapter {
  load(): AppState | null;
  save(state: AppState): void;
  clear(): void;
}
```

Bugün `localStorage` adaptörü kullanılır (anahtar: `fluenta.app-state.v1`). Bir API'ye geçmek
için aynı arayüzü uygulayan `HttpStorageAdapter` yazıp `store/appStore.ts` içindeki adaptörü
değiştirmek yeterlidir. `storage/state.ts` içindeki `normalizeState`, eski kayıtları yeni
şemaya taşır; sunucu tarafında da aynı normalizasyon uygulanabilir.

### Veri modeli (özet)

- `AppState`: `version`, `settings`, `onboarded`, `cards`, `customWords`, `productions`,
  `sessions`, `dailyLog`, `session`.
- `Settings`: aktif dil, oturum planı (dakika), TTS hızı, `membership`.
- `MembershipState`: plan kimliği, fatura dönemi, ücretsiz planda kilitli dil, başlangıç ve
  yenilenme zamanı.
- `SRSCard`: kelime kimliği, durum (`new/learning/review/known`), tekrar sayısı, kolaylık
  katsayısı, aralık, `dueAt`, son değerlendirme.
- `SessionState`: kimlik, dil, adım (`vocab/input/production/done`), kuyruk, hedef kart sayısı,
  adım süreleri, tamamlanan adımlar, değerlendirilen kelimeler, üretim taslağı, başlangıç zamanı.
- `VocabItem`: terim, okunuş, çeviri, örnek cümle + çevirisi, seviye, tür, etiketler.
- `ReadingText`: başlık (özgün + Türkçe), seviye, süre, gövde, Türkçe çeviri, sözlük,
  anlama sorusu.
- `ProductionEntry`: metin, görev, kaynak (`session/free`), dil, zaman damgası.
- `DailyLog`: gün anahtarı → dakika, oturum sayısı, değerlendirilen kart sayısı.

### Aralıklı tekrar (SRS)

`lib/srs.ts` SM-2'nin sadeleştirilmiş bir varyantını uygular:

| Değerlendirme | Yeni kart             | Mevcut kart                          | Kolaylık |
| ------------- | --------------------- | ------------------------------------ | -------- |
| Tekrar Et     | 10 dk                 | 10 dk                                | −0.20    |
| Zor           | 12 saat (0.5 gün)     | aralık × 1.2 (en az 1 gün)           | −0.15    |
| Biliyorum     | 1 gün                 | 3 gün → aralık × kolaylık            | +0.12    |

Aralık 21 güne ulaştığında kart `known` olur. Kolaylık katsayısı 1.3–3.0 aralığında tutulur.
`previewDue` aynı hesabı yaparak düğmelerde “10 dk sonra / 3 gün sonra” gibi önizleme gösterir.

### İçerik ekleme

Yeni kelime veya metin eklemek için `src/data/seed/<dil>.ts` dosyasını düzenleyin.
`src/data/seed/index.ts` dil bazında `vocabFor` / `textsFor` fonksiyonlarını sunar; özel
kelimeler `state.customWords` üzerinden otomatik birleştirilir. Yeni bir dil için:

1. `types.ts` içindeki `LanguageCode` birleşimine kodu ekleyin.
2. `data/languages.ts` içine dil meta verisini ekleyin.
3. `data/seed/<kod>.ts` ve `data/prompts.ts` içine içerik ekleyin.
4. `data/seed/index.ts` ve README'deki haritaları güncelleyin.

Japonca tokenizasyon sözlük tabanlı en-uzun-eşleşme kullanır; metinlerde kana yazımı ve
sözlükte parçacıkların bulunması önerilir. İngilizce/İspanyolca için `Intl.Segmenter`
varsa kelime segmentasyonu, yoksa regex tabanlı ayırma kullanılır.

### Ses

- **TTS:** `speechSynthesis`; dil kodu ve hız ayarı kullanılır. Cihazda yüklü ses yoksa
  tarayıcı varsayılanı denenir.
- **Dikte:** `SpeechRecognition` / `webkitSpeechRecognition`. Desteklenmeyen tarayıcılarda
  düğme devre dışıdır.
- Tüm ses işlemleri `lib/speech.ts` içinde toplanmıştır; farklı bir sağlayıcıya geçmek için
  yalnızca bu dosyayı değiştirmek yeterlidir.

## Üyelik planları

Plan tanımları tek dosyada toplanmıştır: `src/data/plans.ts`. Fiyat, limit ve karşılaştırma
satırları buradan yönetilir; erişim kuralları `src/lib/access.ts` içindedir.

| | Ücretsiz | Plus | Pro |
| --- | --- | --- | --- |
| Günlük süre | 30 dk | 45 dk | Sınırsız |
| Öğrenme dili | 1 | 3 | Tümü |
| Özel kelime | 10 | Sınırsız | Sınırsız |
| Sesli dikte | — | ✓ | ✓ |
| Geçmiş | 7 gün | 90 gün | Tümü |
| Telaffuz / çevrimdışı | — | — | Yakında |

Örnek fiyatlar: Plus **149 TL/ay** veya **1.490 TL/yıl**; Pro **299 TL/ay** veya
**2.990 TL/yıl**. Bu değerler `plans.ts` içinden değiştirilebilir.

### Aşama 1 (bu sürüm): demo yükseltme

- `Planlar` sayfası üç planı, aylık/yıllık geçişi ve karşılaştırma tablosunu gösterir.
- `Yükselt` akışı kart bilgisi istemez; seçilen plan `localStorage` içindeki
  `settings.membership` alanına yazılır. **Bu gerçek bir tahsilat değildir.**
- Kilitler uygulanır:
  - Oturum süresi presetleri (`SettingsModal`) plan limitine göre kilitlenir.
  - Ücretsiz planda `LanguageSwitcher` yalnızca `membership.allowedLanguage` dilini açar;
    diğer diller yükseltme penceresi gösterir.
  - `WritingPad` içindeki sesli dikte Plus ve üzeriyle açılır.
  - `WordsView` özel kelime sayısını gösterir ve limit dolunca ekleme engellenir.
  - `ProgressView` geçmiş penceresini plana göre kısaltır.
- `normalizeState`, kayıtlı planı yüklerken limitleri yeniden uygular (ör. plan düşürülünce
  oturum 30 dakikaya çekilir, dil tek dile döner).

### Aşama 2: gerçek ödeme nasıl alınır?

Kart bilgisi hiçbir zaman Fluenta'nın kendi formunda toplanmaz. Akış şu şekilde kurulur:

1. **Kimlik:** Supabase Auth (e-posta + şifre veya sihirli bağlantı) ya da Clerk/Auth.js.
   Kullanıcı hesabı, cihazdan bağımsız üyelik için gereklidir.
2. **Veritabanı:** Supabase Postgres'te iki tablo:
   - `profiles (id uuid pk, email, created_at, ...)`
   - `subscriptions (user_id uuid pk, plan_id text, status text, provider text,
     provider_customer_id text, provider_subscription_id text, current_period_end timestamptz,
     cancel_at_period_end boolean, updated_at timestamptz)`
   `status`: `active`, `trialing`, `past_due`, `canceled`. Erişim kararı yalnızca bu tablodan
   verilir; istemciden gelen `planId` değerine güvenilmez.
3. **Ödeme sağlayıcısı seçimi:**
   - **Türkiye / TL / yerel kartlar:** iyzico veya PayTR checkout. Vergi ve fatura süreçleri
     Türkiye'ye uygundur; 3D Secure zorunluluğu sağlayıcı tarafından yönetilir.
   - **Global / USD-EUR / abonelik yönetimi:** Lemon Squeezy veya Paddle (merchant of record).
     Vergi ve KDV'yi kendileri toplar; abonelik, iptal ve faturaları panelden yönetirsiniz.
   - Stripe, Türkiye'de yerleşik şirketler için doğrudan hesap açmıyor; bu yüzden ilk sürüm için
     iyzico/PayTR veya Lemon Squeezy/Paddle daha gerçekçi.
4. **Checkout:** “Plus planına geç” düğmesi kendi API'nize (`POST /api/checkout`) istek atar.
   Sunucu, oturumdaki kullanıcı için sağlayıcıda bir checkout/abonelik oturumu oluşturur ve
   dönen güvenli URL'ye yönlendirir. Tutar ve plan sunucuda, `plans.ts` ile aynı kaynaktan
   belirlenir; istemciden fiyat alınmaz.
5. **Webhook:** Sağlayıcı ödeme/iptal/yenileme olaylarını `POST /api/webhooks/...` adresine
   gönderir. İmza doğrulanır, olay idempotent işlenir ve `subscriptions` güncellenir. Bu uç
   nokta herkese açık olabilir ama imza doğrulaması olmadan asla güvenilmez.
6. **Yetkiyi okuma:** Giriş sonrası uygulama `GET /api/me` (veya Supabase RLS ile doğrudan
   `subscriptions` sorgusu) üzerinden planı çeker. `settings.membership` artık yerel demo
   değeri değil, sunucudan gelen salt-okunur bir yansımadır; `setMembership` yalnızca geliştirme
   modunda çalışır.
7. **İptal / plan değişimi:** Müşteri portalı (sağlayıcının hosted portalı) veya kendi
   ekranınızdan sağlayıcı API'sine iptal isteği gider; dönem sonunda webhook planı düşürür.
8. **Test:** Sağlayıcının sandbox ortamı, test kartları ve webhook tekrar gönderimi ile
   `active → past_due → canceled` senaryoları denenir.

Özet sıra: **Auth → checkout (sağlayıcı sayfası) → webhook → `subscriptions` → uygulama
yetkileri**. Frontend yalnızca yönlendirme ve durum gösterimi yapar; para akışı ve kart verisi
tamamen sağlayıcıdadır.

## Notlar

- Uygulama bu sürümde istemci taraflıdır; demo üyelik dahil tüm veriler `localStorage`'da tutulur.
- `localStorage` verisi tarayıcıya özeldir; gizli modda kapatınca silinir.
- Üretim derlemesi `npm run build` ile `dist/` altına alınır; statik olarak yayınlanabilir.
- Grafikler ve ikonlar bağımlılık eklememek için özel SVG bileşenleriyle çizilmiştir.

## Yol haritası

- [ ] Kimlik doğrulama ve cihazlar arası senkronizasyon (StorageAdapter → HTTP)
- [x] Üyelik planları, plan sayfası ve plan bazlı özellik sınırları (Aşama 1, demo)
- [ ] Gerçek ödeme: checkout + webhook + sunucu taraflı yetki (Aşama 2)
- [ ] AI destekli üretim geri bildirimi
- [ ] Konuşma pratiği için telaffuz skoru
- [ ] Daha fazla dil ve içerik paketi
