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
3. **Faz 2 – Lobi ve masa**: SQL (game_tables, table_seats, RLS, create_table/join_table RPC, realtime, touch_updated_at, boş masa düşürme) ✅ 17.12. /masa/ canlı lobi ✅ 17.12 (masa kur 2-4/açık-şifre-davet, kodla katıl, şifre/dolu/bulunamadı hataları, Realtime liste, presence 'lobby' kanalı ile çevrimiçi, broadcast davet, host Holycord kodu → 'Sesli sohbete katıl' (kodu kopyala + app.holycord.com), desteyi değiştir, kalk/kapat). Uçtan uca 3 test hesabıyla denendi. Girişten sonra geri dönüş: sessionStorage 'edhpod-next'. Not: tarayıcısı kapanan oyuncunun koltuğu kalır; lobi 'kimse çevrimiçi değil' masaları soluk gösterir. İleride: eski masaları temizleyen zamanlı görev, host devri.
   /masa/oyun/?t=<masa id> çok oyunculu ✅ 17.12: koltuk + deste Supabase'den, oyun durumu 'km-game-t-<id>' (solo 'km-game-v1' ayrı). Kanal 'table:<id>': broadcast state (herkese açık durum: can, zehir, vergi, tur, komutan hasarı cd{rakipId:n}, komuta bölgesi, masa kartları, mezarlık/sürgün adları, el/kütüphane sayısı), hello (yeni gelen ister, herkes yeniden yollar), log (ortak 'Masa olayları'); presence ile bağlı/bağlı değil. Rakip panelleri: mini kartlar, araziler gruplu, mezarlık/sürgün görüntüleme, kart büyütme. Komutan hasarı + → can −. Oyun sayfası 'lobby' presence'ına da masa koduyla katılır. Koltuk/masa değişince sayfa yenilenir; masa kapanınca uyarı. 2 hesapla canlı test edildi.
   Sırada: el kartı gösterme (reveal), sıra göstergesi, masa efektleri.
   Önceki: /masa/ lobi (önizleme) ✅; /masa/oyun/ tek kişilik test masası ✅ (bölgeler, sürükle-bırak, tap, sayaç, jeton, mulligan, geri al, kütüphane menüsü). Sırada: Supabase Realtime ile çok oyunculu senkron.
   Eski satır:: açık/şifreli/davetli masa, 2–4 oyuncu, canlı senkron.
4. **Faz 3 – Ses**: arkadaşın uygulaması.
5. Sonra: masa efektleri, Disa panelindeki asistan özelliklerinin (öneriler, kombolar, yükseltme) her desteye genellenmesi.

## Bekleyenler
- Supabase: zvrwrcwriutjtvifltua, publishable key alındı (17.12). mailer_autoconfirm=false → 'Confirm email' kapatılmalı (varsayılan SMTP limiti düşük).
- Ses: Holycord. Arkadaştan deep link / iframe / API cevabı bekleniyor; şimdilik kopyala+aç.
- Kullanıcı silecek test hesapları: edhpod.test+l4egq, +a42dgs, +b42dgs, +c42dgs @gmail.com
