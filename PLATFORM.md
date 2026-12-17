# EDHPod – platform notları

Kararlar ve durum. Her önemli adımda güncellenir.

## Kararlar (17.12.2026)
- Site tamamen ücretsiz (Wizards Fan Content Policy; Scryfall verisi ücret/üyelik arkasına konamaz).
- Kart sayfaları ve deste görünümleri giriş yapmadan da görülebilir; giriş yalnızca kaydetmek ve masa kurmak için.
- Mevcut Disa paneli `/` adresinde aynen kalır; platform `/app/` altında büyür.
- Alan adı: edhpod.vercel.app (eski disa-panel.vercel.app ikinci adres olarak kalır). Eski adreste 'yeni adrese geç' bandı çıkar; tıklayınca localStorage (disa-*, km-*) import hash'i ile yeni adrese taşınır. Band yalnız yeni adres yayındaysa (alive.svg yüklenirse) görünür.
- Supabase Site URL / Redirect: edhpod.vercel.app/app/
- Altyapı: Vercel (site) + Supabase (giriş, veritabanı, Realtime). Kart verisi Scryfall (önbellekli, 75'lik toplu istek, 120 ms aralık).
- Oyun masasında kural motoru yok: oyuncular kartlarını kendi oynar; can, komutan hasarı, bölgeler herkese canlı yansır.
- Sesli sohbet: arkadaşın uygulaması entegre edilecek (bilgi bekleniyor).

## Tasarım ilkesi
- Ana sayfa sade kalır: kısa başlık, büyük 'Oyun masası' düğmesi, Destelerim. Yeni özellikler ihtiyaç oldukça, kendi sayfalarında eklenir.
- Oyun masası ayrı sayfa: /masa/ (lobi: masa kur, kodla katıl, açık masalar, çevrimiçi oyuncular). Ortak stil: /assets/edhpod.css.

## Fazlar
1. **Faz 1a – Deste panelleri (yerel)**: deste ekleme (liste yapıştır), deste sayfası, kontrol, eğri, fiyat. ✅ ilk sürüm
2. **Faz 1b – Hesaplar**: Supabase Auth (e-posta+şifre), profiles.username, desteler hesaba (decks tablosu, RLS), yerel desteler girişte otomatik yüklenir, paylaşım linki (#/deste/<uuid>, herkese açık), 'Destelerime kopyala'. Kod: /assets/config.js (URL + publishable key), /assets/auth.js (EDHAuth). ✅ kod hazır
3. **Faz 2 – Lobi ve masa**: /masa/ lobi (önizleme) ✅; /masa/oyun/ tek kişilik test masası ✅ (bölgeler, sürükle-bırak, tap, sayaç, jeton, mulligan, geri al, kütüphane menüsü). Sırada: Supabase Realtime ile çok oyunculu senkron.
   Eski satır:: açık/şifreli/davetli masa, 2–4 oyuncu, canlı senkron.
4. **Faz 3 – Ses**: arkadaşın uygulaması.
5. Sonra: masa efektleri, Disa panelindeki asistan özelliklerinin (öneriler, kombolar, yükseltme) her desteye genellenmesi.

## Bekleyenler
- Supabase: zvrwrcwriutjtvifltua, publishable key alındı (17.12). mailer_autoconfirm=false → 'Confirm email' kapatılmalı (varsayılan SMTP limiti düşük).
- Ses uygulaması bilgisi (kullanıcıdan).
