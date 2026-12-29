# EDHPod – platform notları

Kararlar ve durum. Her önemli adımda güncellenir.

## Kararlar (17.12.2026)
- Site tamamen ücretsiz (Wizards Fan Content Policy; Scryfall verisi ücret/üyelik arkasına konamaz).
- Kart sayfaları ve deste görünümleri giriş yapmadan da görülebilir; giriş yalnızca kaydetmek ve masa kurmak için.
- (17.12 güncel) Ana adres `/` = tanıtım ana sayfası (index.html: başlık, Hesap aç / Giriş yap; girişliyse Destelerime git / Oyun masası; 4 özellik kartı; 3 adım; #import taşıma kodu burada). og:image /assets/og.png (1200x630, PIL + Cinzel/Inter fontsource'tan), simge /assets/icon.svg tüm sayfalarda. Paylaşım adresi: edhpod.vercel.app. Disa paneli `/disa/` adresinde (dosya: disa/index.html; yedek kopya /home/claude/disa/index.html). Kök index.html yalnız #import taşımasını yapar ve /app/ (ya da next) yönlendirir. Eski adres kökü → /disa/.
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

## Ses (Holycord) – 17.12 test
- app.holycord.com iframe içinde beyaz kalıyor (hata mesajı yok, büyük ihtimalle 3. taraf çerez/depolama). Arkadaş yardımı olmadan gömme yok.
- Şimdiki çözüm: 'Ses' düğmesi kodu kopyalar, masaüstünde Holycord'u masanın yanında küçük pencerede açar (telefonda yeni sekme). Oyuncu kodu yapıştırır.
- Arkadaştan istenenler (öncelik): 1) ?code=&name= ile misafir olarak doğrudan katılma linki 2) edhpod.vercel.app için iframe izni + mikrofon 3) oda açan API.

## Deste hazırlama planı (Faz 1c, 17.12 kararı)
- Deste sayfası Disa paneli yapısına getirilecek: kart satırları + görsel, Detay, sayfanın tamamı TR/EN.
- Türkçe kart metni: makine çevirisi + ortak önbellek tablosu public.card_texts (her kart bir kez çevrilir). Kaynak sırası: Chrome masaüstü yerleşik Translator API → MyMemory (CORS açık, anonim 5000 karakter/gün/IP) → İngilizce. MTG terim sözlüğü ile düzeltme. Test: Disa metni anlaşılır çevrildi ama 'except' yanlış çevrildi → sözlük/düzeltme gerekli.
- Kombolar: Commander Spellbook (backend.commanderspellbook.com/find-my-combos). Tarayıcıdan CORS kapalı → Vercel fonksiyonu /api/combos aracılığıyla. 'Desteye 1 kart uzak' kombolar = yükseltme önerisi.
- Kart rolleri: kart metninden otomatik etiket (ramp, çekme, removal, wipe, tutor, koruma).

## Faz 1c – Deste sayfası (17.12) ✅
- /app/#/deste/<id>: 'Kartların görevleri' paneli (rampa, kart çekme, removal, wipe, tutor, koruma, mezarlıktan dönüş; öneri sayılarıyla, dokununca filtre), Liste/Görseller görünümü (S.view), liste satırı: görsel + mana + tür + rol etiketi + TR/EN metin + fiyat.
- Türkçe metin: /assets/tr.js (EDHTr). Koruma: mana sembolleri, kart adı ve anahtar kelimeler {Kn} yer tutucuyla korunur; token→jeton. Önbellek: localStorage 'km-tr-v3' + Supabase card_texts (girişliyse paylaşır; anon okur). 3 paralel. Açılan kombo/kart kuyruğun önüne alınır. MyMemory günlük sınırı testte 43 kartta doldu (cihaz/IP başına).
- Kombolar: /api/combos (Vercel fonksiyonu → Commander Spellbook find-my-combos?limit=400, kırpılmış yanıt). Katlanır 'Kombolar' bölümü: destedekiler + 1 kart uzaktakiler (en popüler 12, eksik kartın fiyatı). 'Nasıl çalışır?' açılınca adımlar çevrilir.
- Seçenek: MyMemory 'de' (e-posta) parametresi günlük sınırı 50k karaktere çıkarır; kullanıcıdan e-posta bekleniyor (isteğe bağlı).

## Faz 1d – Yapay zekâ (17.12) ✅
- /api/ai.js (Vercel, maxDuration 60 – vercel.json). Env: ANTHROPIC_API_KEY, SUPABASE_SECRET_KEY (kullanıcı Vercel'e ekledi). Supabase: deck_notes (okuma: public ya da sahip), ai_usage (RLS kapalı politika = yalnız sunucu).
- Yalnız giriş yapmış kullanıcı (JWT /auth/v1/user ile doğrulanır). Günlük sınır: kullanıcı 150 çağrı / 1.2M, site 4M 'Haiku çıktı eşdeğeri' (Sonnet ×20). Asıl tavan: Claude Console aylık 5$.
- translate: Haiku 5.5 (claude-haiku-5-5), zorunlu araç çağrısı (yapılandırılmış çıktı), 20'lik paket, card_texts'e source='ai' yazılır (mt'yi ezer). İstemci: girişliyse önce AI, olmazsa Chrome/MyMemory.
- notes: Sonnet 5.5 (claude-sonnet-5-5), output_config.effort=low + thinking between_tools (Sonnet 5.5'te forced tool_choice desteklenmiyor → düz metin biçimi, ayrıştırma). Adım 0 = özet (PLAN/ACILIS/MULLIGAN/KAZANMA/ZAYIF/IPUCU), adım i = 15 kart (### ad / G N K T). Eksik kart için ikinci tur. Sıralı istemci döngüsü (yarış olmasın diye), adım ~25-30 sn, deste ~3 dk, maliyet ~0.15-0.20$.
- Haiku notları kural hatası yapıyordu (Disa maliyeti, Anger) → notlar Sonnet'e geçti.

## Masa efektleri (17.12) ✅
- /assets/fx.js (EDHFX): canvas parçacık + WAAPI. Masaya giriş (renk halkası, kıvılcım, güç≥5 sarsıntı, komutan altın afiş), mezarlık (gri, duman, kutuya uçuş), sürgün (yanma, kor), ele dönüş, jeton (parıltı), çekme (kütüphaneden dönerek), tap/untap dönüşü, can (+/− sayı, düşük canda kırmızı kenar), tur afişi, d20 zar animasyonu, rakip panelinde yeni kart ve can efekti. ✨ düğmesiyle kapatılır; 'hareketi azalt' tercihine uyar.

## Adres ve gizlilik (17.12)
- disa-panel.vercel.app: /assets/move.js her sayfada; ilk ziyarette disa-*/km-* (önbellekler hariç) kayıtları #import=…&next=… ile edhpod'a taşır (desteler id ile birleşir, disa-* üzerine yazılır, eskisi '-yedek'), sonra hep aynı yola yönlendirir.
- /app/: giriş yoksa deste listesi, deste ekleme ve yerel deste görünümü 'Önce giriş yap' kapısı; paylaşılmış (public) deste linki girişsiz görünür.
- Desteler varsayılan gizli (is_public=false); 'Paylaşım linki' açar, '🔒 Gizle' kapatır. İlk yüklemede de gizli. Disa paneli 'EDHPod'a aktar' (pub:false).

## Disa notları (17.12)
- /assets/disa-notes.js: paneldeki DT (183 kart, elle yazılmış TR) + TRE'den İngilizceleri. Komutanı Disa olan destelerde 'Detay: nasıl oynanır' bunlardan gelir (öncelik), yoksa AI notu.

## Faz 1e – Yükseltme önerileri (17.12) ✅
- /api/ai action 'upgrade' {deckId, focus dengeli|guc|koruma, budgetUSD, count 5|10|20, bracket 2|3|4}. Sonnet 5.5 (low effort): komutan metni + kart metinleri + görev sayıları verilir; count+yedek aday üretir. Sunucu Scryfall ile doğrular: var mı, commander-legal, renk kimliği, destede yok, GC sınırı (b2:0, b3:3), bütçe toplamı. Sonuç deck_notes.notes.up[key] (key=focus|budgetUSD|count|bracket); deste değişince sig ile eskir. vercel.json maxDuration 120 (Hobby'de kabul edildi; 76 sn'lik istek geçti).
- İstemci: '⬆️ Yükseltme önerileri' kutusu (sahip + giriş), çiftler 🟢/🔴 görselli, Uygula / Hepsini uygula, tek adım Geri al (UNDO), 📋 Paylaşılacak liste (🟢/🔴 + TL). Elle: 'Kart ekle' (Scryfall autocomplete, renk ve tekli kontrol), satırda ✕ (iki dokunuş).
- İlk sürüm sadece kart adı veriyordu → Maskwood Nexus'u çıkarmayı önerdi; metin + görev sayısı eklenince düzeldi.

## Deste ekleme (17.12) ✅
- Araştırma: diğer siteler (Moxfield, Archidekt, ManaBox, playgroup.gg, TableCommander, Cockatrice) link + metin içe aktarma sunuyor; bazıları Moxfield'in engellediğini söylüyor ama Vercel'den api2.moxfield.com/v3/decks/all/<id> çalıştı (test: Winota 100 kart). Archidekt: archidekt.com/api/decks/<id>/ (kategoriler; includedInDeck=false atlanır, 'Commander' kategorisi komutan).
- /api/import.js: ?url= (Archidekt, Moxfield), ?precons=1 (MTGJSON DeckList, 'Commander Deck' türü, 208 deste, 12 sa önbellek), ?precon=<dosya> (MTGJSON deste dosyası).
- /app/#/yeni 4 sekme: 🔗 Linkten al · 📦 Hazır deste (arama) · 📋 Listeyi yapıştır · ✨ Sıfırdan kur (Scryfall is:commander arama → boş deste → deste sayfasında kart ekle / öneri al). Hepsi ortak önizleme (ad, kart sayısı, değer, komutan seçimi, kurallar) → Kaydet.

- Deste ekle tasarım kuralı (kullanıcı, 17.12): uzun açıklama yok; 'Desten nerede?' uygulama seçici (Moxfield, Archidekt, ManaBox, MTG Arena, Kutu destesi, Elimde liste var, Sıfırdan kur) + 2-3 kısa numaralı adım.
- YAPILACAK: ManaBox paylaşım linkiyle içe aktarma (kullanıcı örnek link verecek).
- ManaBox (17.12): paylaşım linkinin biçimi bulunamadı (herkese açık örnek yok) → kullanıcıdan örnek link istendi. Şimdilik: Export → .txt dosyası 'Dosyadan yükle' ya da yapıştır. CSV (ManaBox/TopDecked/Delver Lens): 'Name' + 'Quantity/Count' (+ 'Board') sütunları okunur.

## Masa: kart büyüt (17.12) ✅
- zoomCard(n): büyük görsel + mana/tür + Türkçe metin (EDHTr, tr.js oyun sayfasına eklendi) + İngilizce açılır. Kendi kartın: menünün başında '🔍 Büyüt / oku'. Rakip kartı / arazi çipi / rakip mezarlık-sürgün kartı: dokununca. Masaüstünde fareyle üzerine gelince büyük önizleme de var.

## Logo ve görsel kimlik (17.12)
- Logo: altın '40' madalyonu (Commander başlangıç canı) + dört enerji (yeşil sarmaşık, ateş, kemik, su), kullanıcının ilk 4'lü maç görselinden esinlenerek. Kaynak betik /tmp/logo/make2.py (PIL, Cinzel 900). Dosyalar: assets/logo-512.png (tam), logo-128.png (başlık, kırpılmış), icon-64/32.png, apple-touch-icon.png. .brand i tüm sayfalarda logo-128.
- Ana sayfa görseli: assets/hero.jpg (kullanıcının paylaştığı 4'lü maç görseli; alt yazı kullanıcı isteğiyle kaldırıldı). og.png da bu görselle yenilendi.

## Disa planları yeni sistemde (17.12) ✅
- disa-notes.js'e DISA_PLANS (A Bütçe 20, C Sınırsız 20, K Koruma 3, G Güç ve kombo 10, B Sınırsız tam 54; satır: cat, add, cut, alt(🟡), why, usd, shop) + DISA_PLANS_EN eklendi (panelin PA/PC/PK/PX/PB/PLS ve TRE'sinden).
- Komutanı Disa olan destede '⬆️ Yükseltme önerileri' kutusunun başında '📋 Disa panelindeki planların': sıra C → K → G → A → B (kullanıcının alım sırası: Sınırsız 20 → Koruma → Güç ve kombo). Satır durumu desteye göre: ✓ uygulandı / zaten destede / çıkarılacak kart yoksa DISA_NOTES r=1 zayıf karttan yedek. Uygula, 🟡 Ucuzunu uygula, Hepsini uygula, Geri al, 📋 liste (🟢/🔴/🟡 + TL + dükkan notu).

## Arkadaşlar (18.12) ✅ SQL 06 çalıştı, canlı test geçti (istek, kabul, RLS, çevrimiçi, davet, ?kod, ?ekle, çıkar). Test hesapları: fra4wwvb, frb4wwvb, frc4wwvb (kullanıcı silecek)
- SQL: sql/06_friends.sql → friendships(from_id,to_id,status pending|accepted) RLS select/delete iki taraf; add_friend(target) RPC (ters istek varsa kabul eder); realtime.
- /arkadaslar/: arkadaş linki (?ekle=<uid>, girişsizse giriş sonrası geri döner), kullanıcı adı arama, gelen/giden istekler, arkadaş listesi (çevrimiçi durumu, Davet et, Masasına katıl, herkese açık desteleri, çıkar).
- /assets/presence.js (EDHPres): Destelerim + Arkadaşlar sayfalarında 'lobby' presence {name,page}; davet çubuğu → /masa/?kod=; menüde bekleyen istek rozeti. Masalar/oyun sayfaları kendi kanalını açar (EDHPRES_NOCH).
- Masalar: çevrimiçi listede kendin (sen), arkadaşlar üstte + 'arkadaş' etiketi, ➕ istek, sayfa durumu; ?kod=CODE masaya oturma penceresi açar.

## Masa: kurallar + Arena düzeni + botlar (18.12) ✅
- Kart menüsü kart türü/bölge/oracle metnine göre: arazi turda 1 (G.landT), anlık/büyü → mezarlık, sayaç yalnız yaratık/planeswalker/metninde counter geçen kart, komuta bölgesi yalnız komutan (G.cmdN), cycling/landcycling/foretell/flashback/escape/unearth/embalm düğmeleri; nadir hareketler 'Diğer (başka kart etkisiyle) ▸' altında. Masaya giren kartta c.s=G.turn (summoning sickness).
- Düzen (≥900px): #app tam ekran flex; üstte tek satır çubuk, rakipler kare kutular (avatar=komutan art, can, el/kütüphane/mezarlık/sürgün, kartlar, arazi çipleri), ortada yan panel + 3 şerit (kart boyu şerit yüksekliğine göre --cw), altta el tek sıra üst üste. Mobil: rakipler 3 sütun küçük kutu, el tek sıra.
- Goyf P/T: '*' içeren kartlar mezarlıklardaki kart türü sayısıyla hesaplanır (Lhurgoyf: yaratık kartı sayısı); masada P/T rozeti.
- Botlar (solo test masası): BOTDEF elf ElvenEmpire_KHC, ejderha ReignOfDragons_FDC, zombi UndeadUnleashed_MIC, vampir VampiricBloodline_VOC, melek CallingAllAngels_FDC; en çok 3. G.bots[] (z, life, tax, cd, turn, dead). Bot turu: untap, çek, arazi, mana=arazi+{T}: Add, puanla kart oyna (komutan 3. turdan sonra), basit etkiler (wipe, hedefli yok etme/sürgün, X hasar, kart çek, can, jeton yaratma, temel arazi arama), saldırı hedefi en zayıf oyuncu, bot-bot otomatik blok, sana saldırınca blok penceresi. Anahtar kelimeler: flying/reach, trample, deathtouch, lifelink, menace(bloklanamaz), vigilance, haste, defender. ⚔ Saldır penceresi + Turu bitir ▸. Eleme/kazanma afişi.

## Şifre yenileme (18.12)
- Supabase varsayılan SMTP + Haziran 2026 sonrası ücretsiz proje: e-posta şablonu düzenlenemiyor → e-postada yalnız link var (tek kullanımlık; yeni e-posta eskisini bozar; iletilen/taranan linkler bozulabilir).
- /app/#/kod: A) yenileme linki gönder, B) yöneticiden gelen kodla şifre değiştir (verifyOtp type recovery + updateUser). Süresi dolmuş link (#error_code=otp_expired) bu sayfaya uyarıyla düşer.
- /api/admin (yalnız Darkt id 061dc686-…): action recovery → admin/generate_link'ten email_otp; e-posta göndermez. Hesabım sayfasında '🔑 Oyuncuya şifre yenileme kodu' kutusu, WhatsApp mesajı kopyalanır. (Kod üretme yalnız Darkt hesabıyla denenebilir; 403 kontrolü test edildi.)

## Hata: tüm kartlar komutan (18.12) ✅
- Orhan'ın Tom Bombadil destesi 100 komutan + 0 kartla kaydedilmişti (metin listesinde 'Commander' başlığından sonra boş satır, 'Deck' başlığı yok). Sonuç: kütüphane 0, ele 7 boş kart → masa çizimi çöktü (spinner'da donma), rakip tarafta 100 kart altın çerçeveli göründü.
- Düzeltme: parseList boş satırda komutan bölümünü bitirir, >2 komutan desteye taşınır; fixCmd() app (fromRow) ve masa (MP.deck) okurken düzeltir; bozuk oyun kaydı (cmd>2 ve kütüphane 0 ya da boş kart) yüklenince sıfırlanır; masada JS hatası toast olarak görünür.

## Oyun kuralları (18.12) ✅
- /assets/rules.js (EDHR, Node testleri /tmp/rt.js): parseCost (X, hibrit, phyrexian), manaAbilities (oracle '{T}: Add', tip satırından temel arazi), entersTapped (tap'li, check/fast/slow land, shock 'ask'), pay (renk kıtlığı + eldeki kartların renk ihtiyacına göre otomatik ödeme), effects (ara+karıştır, scry, surveil, çek, mill, can, jeton, hedefli yok et/sürgün/ele, wipe, hasar, drain, elden arazi, mezarlıktan geri), etbText, activated (+sadakat, filtre arazi 'Add'), speed.
- Masa: G.pool, G.phase (mull/beg/m1/cb/m2/end/wait), G.kept, G.mullB, G.landT. Arazi turda 1 + ana evre; büyü hızı/instant-flash; mana yetmezse oynanamaz (Diğer ▸ altında 'kuralı yok say'); vergi; X sorulur; tap'li girme; ETB etkileri; aktif yetenekler ⚡; jeton yetenekleri (Treasure/Clue/Food); oyun başı London mulligan (ilk bedava).
- Çok oyunculu: sıra (MP.act koltuk, MP.tn), 'turn' yayını, 'fx' (rakibin kalıcısına etki, hasar, wipe), 'atk'/'atkres' (saldırı → rakipte blok penceresi → sonuç). ⋯ menüsünde elle düzeltme + 'Sırayı bana al'.
- Düzen: üstte evre çubuğu, solda can/komutan/mana havuzu/olaylar (kaydırmasız), ortada 3 şerit, sağda kütüphane/mezarlık/sürgün yığınları.
- Test: 2 test hesabıyla (mpagv3c, mpbgv3c) sıra, saldırı/blok, komutan hasarı, rakibe yok etme etkisi denendi.

## Masa yardımcıları (18.12) ✅
- Kart menüsü '🏷 İşaret / not koy ▸': +1/+1, −1/−1, isimli sayaç (c.cts), bu tur P/T (c.tmp), özellik ver bu tur/kalıcı (c.tkw/c.kw2), durumlar (c.st: ind, hex, noblock, nountap, stun, goad, face, phase), aura/equipment takma (c.att), not (c.note). Rakiplere pub ile gider, mini kartlarda görünür.
- Kurallar işaretleri kullanır: kw() işaretleri sayar; indestructible yok edilmez (killCard/removePerm), hexproof/shroud/phase hedef listesinde yok, nountap/stun untap'ta, tur sonu tmp/tkw silinir, face-down 2/2.
- sba(): dayanıklılık ≤0 ölür, takılı olduğu kart giden aura mezarlığa; legendRule() girişte seçtirir.
- Tetik hatırlatıcıları (fire/TRG): upkeep, draw, combat, end, attack, combatdmg, landfall, dies, cast, etbo, gyput (Lhurgoyf gibi alt tür süzgeci). Sağda kart; anlaşılan etkide ▶ Uygula (Disa: mezarlıktaki Lhurgoyf → masa test edildi).
- Tur sonu 7 kart atma penceresi; çok oyunculu '✋ Dur' yayını (hold).

## Masa düzeltmeleri (18.12 akşam) ✅
- Görselli jeton: tokenDlg (Scryfall t:token araması, sayı), etkilerden gelen jetonlara tokImg() ile otomatik görsel (km-tokimg-v1); jeton görseli rakibe pub.img ile gider.
- 'oppdisc' etkisi: each other player/opponent/target discards N (+ 'draw a card for each card discarded'); botlar en ucuz kartı atar, MP'de fx 'discard' → rakipte seçme penceresi.
- Menü modal pencerenin içinde açılır (kütüphane aramasında kart menüsü çalışır); menuEl() kaybolursa yeniden yaratır.
- Masadaki kartta Öldü/Sürgün/Ele geri ana menüde ('Rakip ya da kart etkisiyle').
- Yardım ipuçları: data-tip + ❓ aç/kapat (UI.tips). Üst çubuk satıra sarılır, 🎙️ Sesli sohbet düğmesi belirgin (kod varsa yeşil). Rakip arazileri küçük resim (×sayı, tap sayısı). Kartlar büyüdü, sol panel sığar, olaylar 📜.

## Tarama turu (18.12 gece) ✅
- combatCalc(): first strike / double strike iki adım, çoklu blokçu (hasar sırayla öldürücü kadar dağıtılır), trample fazlası, deathtouch (1 yeter), lifelink iki taraf; resolveCombat (bot/ben) ve onAttack (MP) bunu kullanır. Test: 6 senaryo doğru.
- Blok penceresi: her saldıranın altında blokçu düğmeleri, çoklu seçim, menace için en az 2 kontrolü. Botlar menace'ı yalnız 2 blokçuyla ve büyük saldırana karşı bloklar.
- anthem(): 'Creatures/Other X creatures/Elves you control get +N/+N' masadaki P/T'ye eklenir (Glorious Anthem + Elvish Archdruid testi doğru).
- Planeswalker: girişte sadakat (Scryfall loyalty, gerekirse /cards/named), 0'da mezarlık (c.pwi). fillImages çift yüzlü kartın ön yüz metnini ve loyalty'yi alır.
- ⋯ → 👁 Elimi rakiplere göster (MP 'reveal'). Planeswalker/enchantment menüsünde 'Tap et' Diğer'e.
- Bütün sayfalar hatasız, yatay taşma yok. Test kancası: window.__edh (combatCalc, anthem, ptv, kw, G).

## Filtre araziler (18.12) ✅
- Hata: Mossfire Valley gibi '{1}, {T}: Add {R}{G}' araziler kullanılabilir manaya ve otomatik ödemeye girmiyordu (4 arazide 3 mana). RL.payF (filtrelerle ödeme, poolAdd), potential(fl), filtersOf(); botlar da kullanır. Ayrıca R.pay kaynak nesnelerini bozuyordu (used) → kopyalanıyor. X manalı yetenekler (Selvala) filtre sayılmaz.

## Rakip kutuları + bot kaydı (18.12) ✅
- fitOpps(): rakip kutusunda kart genişliği (--ocw) kutu yüksekliğine göre; kalıcılar ve arazi satırı üst üste binmez.
- Bot olay kaydı ödemeyi gösterir: 'Lathliss (4RR: Mountain×4, Sol Ring)'. Test: yalnız 4 Mountain ile Lathliss oynanmıyor, Sol Ring eklenince oynanıyor (kural doğru).

## Equip / aura (18.12) ✅
- Equipment menüsünde '⚔ Equip · bedel' (ana evre, mana öder) → yaratık seç → c.att. Aura girince 'Enchant creature' ise yaratık seçtirir; aurada '🔗 Hangi yaratığa takılı?' de var.
- attachedBonus(): 'Equipped/Enchanted creature gets +X/+Y' ve 'has/gains <keyword>' yaratığa eklenir (kw(), ptv()); yaratıkta ⚔ + özellik ikonları; ekipman yaratığın yanında arkasında durur. Test: Lightning Greaves → Disa: haste + shroud.
- Tetik düzeltmesi: 'creature enters/dies' tetikleri yalnız yaratıkta (Selvala artifact için çıkıyordu).

## İptal + goyf rozeti (18.12) ✅
- runEffects() ilk etkileşimde (hedef seçimi, mezarlıktan seçme) vazgeçilirse {cancelled:true}; activate() (sadakat dahil) ve castCard() (büyüler) oyunu önceki hâline döndürür: sadakat/mana/kart geri, tekrar seçilebilir. Hedef penceresinde '✕ İptal'.
- Mezarlık yığınında '🌀 N tür' rozeti (gyTypes); goyf kartlarında güç/dayanıklılık büyük altın rozet (pt big).

## Oyun sonu (18.12) ✅
- overState(): botlu oyunda ben elendim / bütün botlar elendi; çok oyunculuda ben elendim (tek kalan kazanan adıyla) / bütün rakipler elendi (can 0, zehir 10, 21 komutan hasarı). Bitince myTurn() ve timing() kapalı, üst çubukta '🏁 sonuç + Yeni oyun (+ Lobiye dön)', bir kez sonuç penceresi (G.overSeen). Elenen MP oyuncusunun sırası kendiliğinden geçer.

## Kart kuralları araştırması + paket (19.12) ✅
- Araştırma: EDHREC sırasıyla ilk 1.050 Commander kartı + 6 deste (253 kart) = 2.459 yetenek satırı. İşlenen satır %65 → %72,8; işlenmeyen 642 → 462 (geri kalan uzun kuyruk: can't be countered, +1/+1 çarpanları, mezarlıktan arazi oynama, kopyalar, saldırı vergisi…).
- rules.js: modal (Choose one/two…), addCost (kurban/kart at/can), effects: addmana, counter, returnland, pump, teamkw (iki dizilim), selfloss, exilegy, regrow any, dig (üstten bak-seç-kalan alt/mezarlık), untapself; 10+ sayılar.
- Masa: costReduce (renk/tür/alt tür/instant-sorcery/seçilen tür; botlar da), extraLands (G.landN), noMaxHand, staticKw ('creatures you control have'), seçilen tür/renk anthem, untap'lenmeyen artifact, 'enters with N +1/+1', yaratık türü/renk seçimi (c.ctype/c.ccolor, notta görünür), starVal el/arazi/yaratık/artifact/mezarlık sayısı, prowess, cascade, 'can't block', MP counter (fx counter → rakipte son kart mezarlığa sorusu) ve exilegy.

## Kalan kural eksikleri (19.12 notu, kullanıcı 'not al' dedi)
- Stack / rakibin turunda instant ile cevap; 'can't be countered' (counter yardımcısında 'Hayır' seçeneği var).
- +1/+1 sayaç ve jeton çoğaltıcılar (Hardened Scales, Doubling Season, Mondrak).
- Mezarlıktan arazi oynama (Ramunap Excavator, Crucible), kopya yaratıklar (Spark Double, Phyrexian Metamorph).
- Saldırı vergisi (Propaganda, Ghostly Prison), hasar ikiye katlama, can kazancı ikiye katlama.
- Rakibin sürekli etkisi benim yaratıklarıma (ör. rakibin Plague Engineer'ı) otomatik işlemiyor; 🏷 −1/−1 ile elle.
- Kicker / adventure / MDFC arka yüz, bedel indirimi 'for each' türleri.

## Bekleyenler
- Stack / rakibin turunda instant ile cevap; bedel indirimleri; kicker/adventure/MDFC; ManaBox linki (kullanıcı örnek verecek); masa sahibi ayrılınca sahipliği devretme.
- Supabase: zvrwrcwriutjtvifltua, publishable key alındı (17.12). mailer_autoconfirm=false → 'Confirm email' kapatılmalı (varsayılan SMTP limiti düşük).
- Ses: Holycord. Arkadaştan deep link / iframe / API cevabı bekleniyor; şimdilik kopyala+aç.
- Test hesapları: l4egq/a42dgs/b42dgs/c42dgs silindi (17.12). aicya4o ve up3kl44 de silindi (17.12). Açık test hesabı yok.

## Ses ve müzik (19.12)
- assets/sound.js: Web Audio ile kodla üretilen müzik (Re minör pad + bas + çan; saldırıdan sonra 3 ölçü davul katmanı) ve efektler. Dosya yok, telif yok (resmi MTG müziği kullanılmadı).
- EDHFX çağrılarına sarılır: drawn/moved/rot/token/life/oppLife/banner/dice/oppIn. Saldırı: doAttack 'attack', onAttack + bot saldırısı 'alarm'.
- Masa üst çubuğunda 🔊 düğmesi: müzik/ses aç-kapa + iki ses seviyesi, localStorage km-snd-v1. Varsayılan: müzik açık (kısık), sesler açık. Ses ilk tıklamada başlar (tarayıcı kuralı); sekme gizlenince durur.
- (19.12 akşam) Müzik değişti: assets/music.js — resmi Magic: The Gathering YouTube kanalındaki 4 albüm, YouTube IFrame API (youtube-nocookie) ile sol altta 200×200 görünür mini oynatıcı (sürüklenir, ⏮⏯⏭, ses). Albümler: SNC Official Soundtrack (4bqCz5wd_T0), NEO Official Soundtrack playlist (PL3rP64NRtmbhJrSFVKxb_59X8mgmcbavK), Aetherdrift Lo-Fi (oEEmESAFOto), Edge of Eternities Cosmic Synthwave (rXxR7j3Q5TA). 'mix' = albüm bitince sıradakine geçer. Ayar km-mus-v1. Kodla üretilen müzik kapalı (sound.js S.synth=false), efektler aynı.
- (19.12 gece) Oyun sesleri kayıtlı seslere geçti: assets/sfx/*.mp3 (34 dosya, ~500 KB), kaynak "SFX Kit by Wyzowl" CC0 (npm @fastmotion/sfx). sound.js SFX haritası: kart kayması/dokunma, büyü = whoosh+parıltı, yaratık = darbe+davul, komutan/kazanma = sting, saldırı = davul+metal, ölüm = dağılma+bas düşüşü, hasar = darbe/slam/gök gürültüsü. Örnek yüklenmezse eski sentez sesi yedek.

## Kural güncellemesi aşama 1–2 (20.12)
- Aşama 1: docs/RULES.md — Comprehensive Rules (2026-11-06) bölümleri (103/104/506–511/603/608/613/614/704/903, 702 listesi) özetlendi + masadaki durum ✅/⚠️/❌.
- Aşama 2 (başladı): CR 603.5'e göre zorunlu ve seçimsiz tetikler otomatik (fire → trigAuto → trigApply). UI.autotrig ile kapatılır.
- Aşama 2 yapıldı (20.12 sabah): 704.5b boş kütüphane kaybı (G.emptyDraw) · savaş dışı hasar birikir c.dmg + dealDmg + SBA + tur sonu temizliği · toplu hasar effect 'dmgall' (+MP fx) · −1/−1 sayaç c.mct + effect 'mctr' + sayaç yok etme · Ward (pickTarget sarmalayıcı, wardOf) · Kicker (castCard onay + kickF).
- Aşama 2 tamam (20.12 sabah, 2. tur): cmdDest (UI.cmdz ask/cmd/stay, 🔊 penceresinde) · killCard('me') artık move ile (ölüm tetikleri) · Protection (protOf/protects: pickTarget, canBlock, combat hit) · MDFC/Adventure (castCard sarmalayıcı → castCore, dfcFaces, regFace: CARDS['face:'+ad], c.fn masadan çıkınca geri) · Kalan büyük iş: yığın/cevap (MP'de ⏸ Bekle var).

## Görünürlük + mobil (20.12)
- Masa ≥900px: yaratık şeridi tam genişlik, artifact|arazi yan yana (.ln-cre/.ln-oth/.ln-land), fitHand min kart 58px (tek/çift satır hesabı), rakip bandı clamp(140px,21vh,240px).
- <900px (tablet/telefon): pano yan panelden önce, kartlar clamp(64px,15vw,118px), elde clamp(62px,12.5vw,104px), üst çubukta ❤ can (.mlife), kayıt kutusu gizli (📜 ile açılır); ≥600px artifact|arazi yan yana; <600px üst çubuk sarılır (Turu bitir görünür).
- PWA: /manifest.webmanifest (start_url /app/, standalone, icon-192, logo-512, icon-maskable-512) tüm sayfalarda link + apple meta. Telefonda "Ana ekrana ekle" ile uygulama gibi açılır. Service worker yok (önbellek sorunu olmasın diye).

## Kapsam ölçümü (20.12, Disa precon + panel ekleri + arkadaşın Lathril destesi, 215 kart / 399 satır)
- Kabaca %72 satır otomatik/yarı otomatik, 26 satır yalnız tetik hatırlatması, 84 satır elle.
- En sık eksik gruplar (sıradaki iş): Regenerate · Dredge / Madness / Encore / Escape bedeli · mezarlıktan statik (Anger, Brawn) · tip anthem'leri ("Other Elves you control get +1/+1") ve "creatures you control have haste/trample" · komutan varken bedelsiz (Deadly Rollick, Deflecting Swat) · edict (Liliana of the Veil −2) · Chandra's Ignition · Greater Good / Altar of Dementia (kurban edilenin gücü) · Living Death · tip değiştirenler (Conspiracy, Maskwood, Urborg/Yavimaya) · Coram, Six, Icetill (mezarlıktan oynama) · kopyalar · stack.

## Ekran iyileştirmesi 1 (20.12)
- Gruplama: grpKey/grpRow/cGH — aynı jeton (ad+P/T+görsel+tap+bu tur girdi) ve aynı arazi (ad+tap) tek kartta ×N rozeti; işaretli/sayaçlı/hasarlı/takılı olanlar gruplanmaz. Menü: 'gtap' grubu tap/untap, 'gdel' jeton grubunu kaldır. Saldırı penceresi jetonları yine tek tek listeler.
- fitHand: 1–3 satır için en büyük kart boyunu seçer (tap'li kart genişliği hesaba katılır).
- Tap'li kart soluk + ↷ işareti; menü açıkken büyük önizleme gizli (body.menuopen).
- Telefon/tablet: üst çubuk yapışkan (kaydırınca Savaş / Turu bitir hep görünür).
- Sonraki ekran işleri: telefonda üst çubuğu sıkıştırma (ikincil düğmeler ⋯ altında), saldıran kartı vurgulama, oynanabilir el kartını parlatma.

## Ekran iyileştirmesi 2 + kural grubu (20.12 öğle)
- Ekran: canPlay → oynanabilir el kartı yeşil parlar · doAttack c.atkT → saldıran kart kırmızı çerçeve (o tur) · telefonda ikincil düğmeler (.sec) ☰ (GBM) altında.
- Kurallar: chosen-type anthem regex hatası düzeltildi ('\b' kaçışı; Conspiracy/Ashes of the Fallen artık çalışır) · mezarlıktan statik (Anger/Brawn: "As long as this card is in your graveyard and you control a X, creatures you control have K") · Regenerate (c.regen kalkanı: removePerm/killCard/SBA hasar; tur sonunda silinir) · edict 'edict' (target player / each opponent sacrifices; bot en zayıfı, MP fx 'edict' alıcı seçer) · 'ignite' Chandra's Ignition · kurban edilen gücü SACPOW (Greater Good çek, Altar of Dementia mill — MP fx 'millN') · komutan masadaysa bedelsiz (Deadly Rollick, Deflecting Swat, Fierce Guardianship) el menüsünde 👑.
- Kalan: Dredge / Madness / Encore / Escape bedeli · Living Death · Conspiracy/Maskwood tip (Maskwood) · Urborg/Yavimaya · Coram/Six/Icetill (mezarlıktan oynama) · kopyalar · stack.

## Kural grubu 3 (20.12 öğleden sonra)
- Escape sürgün bedeli (N kart / Nethergoyf 4+ tip) · Dredge (draw içinde prompt, UI.dredge='off' kapatır) · Madness (elden mezarlığa atılınca confirm → sürgün → madness bedeliyle oyna) · Encore (rakip sayısı kadar haste jeton, sacEnd tur sonunda) · Living Death (me+bot+MP fx) · Urborg/Yavimaya (srcsOf ek arazi tipi) · hasType: Changeling/Maskwood/Conspiracy/Ashes → Disa + Maskwood her yaratığı masaya döndürür (canlı test edildi) · Icetill tarzı "play lands from your graveyard" · Six retrace.
- Kalan: kopyalar (Spark Double vb.) · stack/cevap · Coram · Chainer.

## Kural grubu 4 (20.12 öğleden sonra, "durmadan devam")
- Kopyalar: onEnter "enter as a copy of" → pickTarget0, c.cpy/c.fn/c.nonleg (+1/+1 Spark Double), kopya seçilene kadar SBA beklemez (canlı test: Spark Double → Syr Konrad +1, legend rule yok) · 'tokcopy' jeton kopyası.
- Yığın: MP'de büyü çözülmeden stackWait (UI.stackw sn, varsayılan 3, 🔊 ayarlarında) → rakipte "⚡ Cevap ver / Geç" çubuğu → cevap veren "✓ Bitti" diyene kadar bekler; bekleme sırasında gelen counter fx → büyü mezarlığa ("can't be countered" kontrolü). Olaylar: 'stack', 'stackr'.
- Coram (milledT + G.coramL/S), Chainer ('gycast'), "Discard a card:" bedelli yetenekler, untap/tap hedef ('untapT','tapT'), 'drawEach', 'drainEach', X'li pump + kazanılan yetenek, Overwhelming Stampede (GP), Seedborn Muse (seedborn()).
- Kapsam: 215 kart / 399 satır → ~%82 otomatik/yarı otomatik (öncesi %72), 27 tetik hatırlatma, 44 elle.
- Eklendi: Exalted (tek saldıran +N/+N), araziden yaratık 'animate' (Raging Ravine vb., c.anim, isCre/ptv).
- Kalan elle: Myriad, Impending, Tempt with Mayhem (kopya büyü), Garruk emblem, Grist mezarlıkta yaratık, Hermit Druid, Pithing Needle kilidi, Realmwalker, Bloom Tender, Sawhorn Nemesis, Zilortha.

## Kural grubu 5 (20.12)
- Kendine +1/+1 sayaç tetikleri ('ctr' to:'self', otomatik: Champion of Lambholt, Marwyn, Taurean Mauler "may") · Craterhoof (p:'NC') · tip bazlı toplu güçlendirme (Elvish Warmaster: type) · 'untapAll' (Copperhorn Scout) · 'hermit' Hermit Druid (atılanlar gyput tetikler) · Garruk +1 "another target" · "you may draw".
- Canlı test: Hermit Druid → 3 kart mezarlığa, Forest ele; Disa Tarmogoyf + Necrogoyf'u otomatik masaya döndürdü; Champion of Lambholt otomatik +2.
- Kalan elle: Pyrogoyf giriş hasarı, Necrogoyf her bakımda discard, Junji ölüm modu, Barrowgoyf savaş hasarı mill, Lathril savaş hasarı jetonu (savaş hasarı tetikleri genel), Myriad, Impending, Tempt with Mayhem, Garruk emblem, Liliana −6 yığınlar, Pithing Needle, Realmwalker, Bloom Tender, Utopia Sprawl, Sawhorn Nemesis, Zilortha, Kaya's Ghostform, Animate Dead aura bağı.

## Kural grubu 6 (20.12)
- Savaş hasarı tetikleri kart bazında: combatCalc pd (saldıran → oyuncuya hasar), resolveCombat LASTPD, MP atkres pd; fire('combatdmg',{pd}) "~ deals combat damage" yalnız hasar veren kart için, t.amt. 'that many' → n:'AMT' (Lathril jeton, Barrowgoyf mill). Canlı test: Lathril 2 hasar → 2 Elf Warrior otomatik; Barrowgoyf "may mill that many" → 2 kart mill.
- Pyrogoyf: etbo "this creature or another Lhurgoyf" (kendisi + tip filtresi), dmg n:'CPOW' (giren yaratığın gücü).
- Necrogoyf: necroCount() — benim bakımımda (startTurn) ve bot turunda her Necrogoyf için 1 kart attırır (MP: rakiplerdeki Necrogoyf da sayılır).
- Modal tetikler (Junji "When ~ dies, choose one —"): t.modes, alt satırlardaki • seçenekleri pickModes; non-Dragon diriltme; "each opponent discards … and loses N life".
- Kalan elle → kural grubu 7'de bitti.

## Kural grubu 7 — kalan elle kartlar (20.12)
- Barrowgoyf: mill sonrası "mill edilenlerden yaratığı ele al" seçimi (mill pick:'creature').
- Myriad (Polygoyf): saldırıda, saldırılmayan her rakibe aynı güçte hasar (jeton kopyası yerine yaklaşık).
- Impending (Overlord of the Balemurk): elde "⏳ Impending N" ile ucuz oynanır, c.imp sayaç; sayaç varken yaratık değil, tur sonunda −1.
- Tempt with Mayhem / "copy that spell": mezarlıktaki son anlık/büyülerden seçileni kopya olarak yeniden çözer.
- Garruk emblem: G.emblems; emblemli oyuncuya saldıran yaratıklarım +5/+5 trample.
- Liliana of the Veil −6: botta yığınları sen ayırırsın, bot değeri düşük yığını kurban eder (MP'de elle).
- Pithing Needle / Sorcerous Spyglass: girişte kart adı (c.pname, ağda paylaşılır); o adın mana dışı ⚡ yetenekleri menüde kilitli.
- Realmwalker: kütüphane menüsünde üst kart görünür; seçilen türden yaratıksa oradan oynanır.
- Bloom Tender: kalıcılarındaki her renk için 1 mana (vivid). Utopia Sprawl: seçilen renkte ek mana kaynağı.
- Sawhorn Nemesis: seçilen oyuncuya ve kalıcılarına gelen hasar ×2. Zilortha: Human olmayan saldıranlar bloklansa da hasarı oyuncuya verir.
- Kaya's Ghostform: büyülenen kart ölünce/sürülünce masaya döner, aura mezarlığa. Animate Dead: girişte herhangi bir mezarlıktan yaratık seçilip masaya gelir, aura ona bağlanır (−1/−0 aura metninden).
- Canlı test (20.12): Impending elden 1B ile oynandı, 5 sayaçla Artifact/Enchantment şeridinde; Pithing Needle (Lightning Greaves) Equip'i kilitledi; Realmwalker kütüphane menüsünden Tarmogoyf'u oynattı (1G). Savaş gerektirenler (Myriad, Zilortha, Sawhorn, Barrowgoyf seçimi) kod düzeyinde.
- Myriad: saldırılmayan her rakibe saldıran, tap'li gerçek jeton kopyası (bot: oto-blok + savaş, sonra sürgün; MP: 'atk' olayı, rakibin atkres'i gelince ya da tur sonunda sürgün).
- Liliana −6 MP: 'piles' olayı — sen rakibin kalıcılarını iki yığına ayırırsın, rakibin ekranında seçim penceresi açılır, seçtiği yığını kurban eder.
- Tempt with Mayhem: botlar hasar veren büyüyü kopyalar (sana hasar, sana +1 kopya), MP'de 'tempt'/'temptr' olaylarıyla her rakibe sorulur (30 sn); kopyalayan kendi tarafında çözer, sana her biri için +1 kopya.
- Canlı test (20.12): Polygoyf 3 bota karşı — hedef bota 3, iki jeton kopyası diğer iki bota 3'er hasar; jetonlar savaştan sonra kalktı. Liliana −6 / Tempt with Mayhem çok oyunculu yolu iki giriş yapmış oyuncu ister, ilk gerçek masada denenecek.

## Tetik onayı (20.12)
- Seçimsiz zorunlu tetikler artık sessiz çalışmıyor: ortada turuncu çerçeveli kart çıkar (kart resmi, "Tetiklendi · olay", sebep kart, yapılacakların düz Türkçe listesi, kart satırı), tetikleyen kart masada parlar, ▶ Devam / ✕ İptal. Birden çok tetik sıraya girer (+N sırada).
- Mod (🔊 ayarlar ve tetik kutusundaki ⚙): ask = her seferinde sor (varsayılan) · fast = 4 sn geri sayım, sonra kendiliğinden (İptal edilebilir) · off = hepsi tetik kutusuna. UI.trigm; eski UI.autotrig kullanılmıyor.
- Kaya's Ghostform dönüşü de aynı onaydan geçer (custom:'ghost').

## Planeswalker düzeltmesi (20.12)
- activate(): sadakat dalında 'typeof sacPow' TDZ hatası verdiği için HİÇBİR sadakat yeteneği çalışmıyordu (sadakat değişiyor, etki yok). sacPow:0 yapıldı.
- Grist +1: jeton + 1 mill, mill edilen Insect ise +1 sadakat ve tekrar.
- Elle 'Sadakat +1/−1' butonları 'Diğer' alt menüsüne taşındı ve 'elle, yetenek değil' diye etiketlendi.
- Canlı test: Grist +1 → Insect 1/1 jeton + Nyx Weaver mill; −5 → her rakip can kaybı.

## Genel kontrol (20.12)
- Statik tarama: tüm sayfa scriptleri eslint (no-undef) + aynı kapsamda TDZ (eslint-scope) — temiz.
- Otomatik bot oyunu (12 tura kadar, Hazar listesi uygulanmış deste, 3 bot): konsol hatası yok.
- Düzeltilen hatalar:
  - Kart verisi yüklenmeden oynanan kart anlık büyü sayılıp bedelsiz mezarlığa gidiyordu → menü "yükleniyor" der; Scryfall hatasında yeniden dener.
  - Pain land / Talisman renkli mana 1 hasar vermiyordu; Tainted lands Swamp şartı yoktu. Ödeme planı seçeneğe göre can sayar (lifeOf).
  - Archon of Cruelty: discard + 3 can kaybı + 3 can kazanma eksikti; "target opponent" listesinde sen de vardın.
  - Accursed Marauder (nontoken edict), Victimize, Golgari Thug (kütüphane üstüne), Reanimate can kaybı, Maelstrom Pulse aynı isimliler, Faithless Looting discard, Myriad Landscape arama, Riveteers Charm sürgünden oynama, Masked Vandal mezarlıktan sürgün şartı, Assassin's Trophy kendi kütüphaneni karıştırmıyor.
  - Syr Konrad artık yalnız yaratık kartlarında tetiklenir; rakip ve jeton ölümleri ve mezarlıktan çıkış (gyleave) tetikler.
  - Insidious Roots (bitki + sayaç, jetonlar mana verir), Coram +X/+0 (ve gösterim), Selvala kart çekme, Chainer haste, Grist mezarlıkta Insect.
  - Can kaybıyla 0'a düşen bot elenir.
- Canlı doğrulama: Deadbridge Chant 10 mill → Disa ×2, Konrad ×5, Insidious ×2 sıralı onay; Changeling Outcast saldırısı → Disa Tarmogoyf jetonu; Reanimate Archon → −8 can, Archon tetiği, Chainer haste, Selvala çekme.
- Test edilemeyen: iki hesaplı çok oyunculu masa (Liliana −6 yığın, Tempt with Mayhem, MP edict nontoken).

## Rastgele botlar + genel bot etkileri (20.12)
- Bot penceresi artık 3 yuva: 🎲 Rastgele (karışık) · 📦 Rastgele resmi Commander hazır destesi (MTGJSON listesindeki yüzlerce deste) · ✨ Rastgele yasal komutan + üretilen deste · eski 5 tema · boş. Seçim UI.bslots'ta saklanır.
- /api/import?random=1: Scryfall'dan rastgele yasal komutan (partner/background hariç), renk kimliğinde EDHREC sırasına göre ilk 350 karttan ağırlıklı seçim + komutan metnindeki kabile/temaya göre sinerji kartları (en çok 7 adet 6+ mana), renkli non-basic araziler, kalan basic'ler pip oranına göre. ~3–6 sn.
- Bot simgesi komutan renginden (☀️🌊💀🔥🌳 / 🌈 çok renk / ⚙️ renksiz). Kart önbelleği 3200 kayıtta en eskiler silinir (masadakiler korunur).
- botFx: botlar kural modülünün çözdüğü her adımı otomatik seçimle uygular (çekme, can, mill, jeton, yok etme, hasar, edict, wipe, arama, diriltme, sayaç, pump, discard, dig, fight/bite, proliferate, monarch, Fog…). Büyüler, giriş etkileri, bakım / saldırı / tur sonu tetikleri ve modal büyüler (ilk N mod) bu yoldan geçer. Bot sana discard ettirirse en az değerli kart otomatik atılır.
- Yeni kurallar (oyuncu + bot): proliferate, +1/+1 sayaçları ikiye katlama, her (türdeki) yaratığa N sayaç, yaratık/artifact/arazi başına mana, fight / bite, Fog, monarch (tur sonunda çek, savaş hasarıyla el değiştirir), "up to two target …" sürgün/yok etme, look at the top N → N tanesi ele, rakip kart çekince can kaybı (Sheoldred, Underworld Dreams…), "Creatures your opponents control get −N/−N".
- Kapsama ölçümü (EDHREC ilk 2450 kart, 4635 satır, yalnız kural modülü): %55.5 → %56.7. Masa tarafındaki statikler (equip/aura bonusları, anthem, ek bedeller, tür seçimi, maliyet indirimi…) bu sayıya dahil değil. Sıradaki büyük gruplar: Hardened Scales/Doubling Season türü değiştirme etkileri, Class/Level, sayaç taşıma, "can't be countered", ek tur, kopya tetikleri.

## "Ne oldu, neden?" (20.12)
- Bot hamleleri adım adım: her büyü/kalıcı, komutan, bakım/saldırı/tur sonu tetiği ve saldırı için mavi çerçeveli kart (kart resmi, ne oldu, 💡 neden, kart metni), ▶ Devam ya da ⏩ Bu turu hızlı geç. Ayar: 🔊 → "Bot hamleleri: adım adım / sadece listede".
- Sol altta "📜 Ne oldu, neden?" listesi (son 6 olay, ▾ ile küçülür, ayardan kapatılır): bot hamleleri, savaş sonuçları, kendi tetiklerin (uygulandı/iptal), kural ölümleri (704.5f/g/i).
- Her bot etkisinin nedeni yazılır (hedef seçimi: en tehlikeli / öldürebileceği en güçlü / en düşük canlı rakip; arama: en yüksek mana değeri …). Uygulanamayan etki açıkça "otomatik uygulanamadı" diye yazılır.
- Düzeltmeler: anahtar kelime artık sadece anahtar kelime satırlarından okunur (Bello'nun metnindeki "haste" onu hızlı yapıyordu); botlar X bedelini kalan manayla öder; "if …" şartlı bot tetikleri kontrol edilir, bilinmeyen şart uygulanmaz; "you may …. If you do" bedellerini bot atlar (Braids bedava kart çekiyordu); çözülemeyen, karşı büyü ve sadece mana veren büyüleri bot oynamaz; hatırlatma metinleri (parantez) çözümden çıkarıldı (Opt çekmiyordu); satır sonundaki cümleler birleşik çözülür (Ponder); "Its controller creates …" jetonu hedefin sahibine (Pongify).
- Kontroller (tekrarlı): eslint + TDZ + 49 kural testi her değişiklikten sonra; 4 otomatik botlu oyun (rastgele hazır / üretilmiş / karışık, ~12'şer tur, 50–80 bot hamle kartı) hatasız; Disa senaryosu (Deadbridge Chant → 9 sıralı tetik, Changeling Outcast → Tarmogoyf jetonu) tekrar geçti.

## Kart kapsamı turu 2 (20.12)
- Ölçüm yöntemi: EDHREC'e göre en çok oynanan 4200 Commander kartı, 8366 kural satırı. "İşleniyor" = kural modülü etkiyi çözüyor ya da mana yeteneği / anahtar kelime / masada işlenen statik (aura-ekipman bonusu, anthem, maliyet indirimi, ek bedel, tür/renk seçimi, değiştirme etkileri …).
- Sonuç: %71.7 → %74.1 (bu turdaki eklemelerle). Kalan ~%26 tek tük kurallardan oluşan uzun kuyruk (en büyük grup 28 kart).
- Bu turda eklenenler: Hardened Scales (+1) ve Doubling Season / Branching Evolution türü sayaç ×2, Parallel Lives / Anointed Procession / Mondrak türü jeton ×2, "each of up to two target creatures" sayaç, "When ~ dies … return it to the battlefield", Dark Confidant, üst kartı sürgünden oynama (Etali/Laelia türü tek kart), tetikten "add one mana of any color", gain control (Agent of Treachery; "until end of turn" tur sonunda geri), "damage divided as you choose", kendini sürgüne gönderen büyüler, Howling Mine / Rites of Flourishing, kartın kendi maliyet indirimi (Blasphemous Act, The Great Henge …), "Creature tokens you control get +N/+N", botlarda "choose one —" tetikleri.
- Sıradaki büyük gruplar: Class/Level kartları (25), "You may look at / play from the top of your library" (Bolas's Citadel, Future Sight ~30), devotion tanrıları (14), "Until end of turn, your life total can't change" türü koruma büyüleri (13), "Whenever … deals combat damage, put a counter on that creature" (12), Brash Taunter türü hasar yansıtma (11), mana ikiye katlayanlar (Crypt Ghast, Mirari's Wake 7), Propaganda vergileri (6), "Your opponents can't cast spells" (6), Hideaway (6).

## Kart taraması 3 — gerçek masa kodundan geçirerek (20.12)
- Test düzeneği (tarayıcıda): Disa paneli + tüm planlardaki 196 kartın her biri için masa sıfırlanır (16 arazi, Sol Ring, 2 yaratık; mezarlıkta yaratık/arazi/büyü; botta yaratıklar), kart elden menüyle oynanır, açılan pencereler otomatik cevaplanır, masada kalırsa ilk ⚡ yeteneği denenir; önce/sonra durum karşılaştırılır.
- Sonuç: 196 kartta hata yok. Değişiklik yapmayanların hepsi sabit/tetik kartı, arazi, mana taşı ya da bu masada anlamı olmayan kart (Deflecting Swat: hedef değiştirme). Bulunup düzeltilenler: Final Parting (2 kart ara: biri ele, biri mezarlığa), Kaya's Ghostform / "you control" auraları rakip yaratığa takılabiliyordu ve rakip yaratığa takılı auralar mezarlığa gidiyordu, Plague Engineer, Wheel of Fortune / Reforge the Soul (el atılmıyordu), Sign in Blood (kart çekmiyordu), Gray Merchant (adanmışlık), Exsanguinate / Kokusho ("kaybettirilen kadar can"), Tamiyo's Safekeeping türü koruma, Torment of Hailfire, Sylvan Library, Massacre Wurm, "kütüphane ve/veya mezarlıkta ara" (Invasion of Ikoria), devotion tanrıları (adanmışlık yetmezse yaratık değil).

## Ekipman / aura taraması (20 Ara 2026)
Tetikleyen: The Reaver Cleaver'ın hazine yeteneği çalışmıyordu. Top 700 Commander ekipman + aura (EDHREC sırası) satır satır tarandı.
- **Verilen tırnaklı yetenekler**: `Equipped creature has "Whenever this creature deals combat damage…/attacks…/dies…"` artık takılı yaratık için tetiklenir (Reaver Cleaver → hasar kadar Treasure, Ceremonial Knife, Thief's Knife).
- **"Whenever equipped/enchanted creature …"** saldırı / ölüm / savaş hasarı tetikleri yalnız takılı yaratık için (Swords, Skullclamp, Jitte, Explorer's Scope, Mage Slayer, Robe of the Archmagi, Quietus Spike). `~ attacks` tetikleri de artık yalnız gerçekten saldıranda (Coram vb.).
- **Jitte tipi**: "put N charge counters on ~" → `cts`; "Remove a charge counter from ~: Choose one —" aktif yeteneği sayaç bedeli + mod seçimiyle (Lost Jitte de).
- **Statikler**: can't be blocked, can't attack / can't block (Pacifism; rakibe takılı auralar artık her masadan okunur), base P/T (Belt of Giant Strength), "+X/+X where X is …" (Bonehoard, Staff of Titania, Runechanter's Pike), "for each" (Blackblade), "as long as … legendary" (Champion's Helm, Tenza).
- **Girişte**: Living weapon (Germ 0/0 + takılır: Batterskull), "When ~ enters, attach it to target creature you control" (Embercleave, Maul, Mithril Coat).
- **Botlar**: artık kendi savaş hasarı tetiklerini uygular (kendi metinleri + ekipman/aura) ve feed'de nedeniyle gösterir.
- Hedefli / "may" tetikler de onay kartına gelir; Devam deyince hedef sorulur (hızlı modda bunlar kendiliğinden geçmez).
- "Each player mills" (Coram, Sword of Body and Mind) herkese uygulanır.
Ek tur (aynı gün): 
- **Infect / wither / toxic**: oyuncuya zehir sayacı (10'da elenir), yaratığa −1/−1 sayaç; ekipman/auradan gelen infect/toxic de (Grafted Exoskeleton, Phyresis).
- **Çift hasar**: Mjölnir, Inquisitor's Flail (savaş hasarı ×2).
- **Doesn't untap**: aura/ekipmandan (T-45, Dance of the Dead) hem sende hem botlarda.
- **Goad**: aura (Impetus'lar, Bloodthirsty Blade) ve etki ("goad target creature", Komainu). Goad'lı yaratık saldırmak zorunda, goad edene saldıramaz (başka rakip varsa); botlar da uyar. Goad, goad edenin sonraki turunda biter.
- **Ek savaş evresi**: Genji Glove, Hexplate Wallbreaker ("ilk savaş" koşuluyla), Relentless Assault vb. "▸ Ek savaş" butonu; botlar da ek savaş yapar.
- **Reconfigure** (Lizard Blades, Lion Sash, Komainu): takılınca yaratık değil ekipman; çıkarınca tekrar yaratık.
- **Job select / For Mirrodin!**: girişte Hero 1/1 / Rebel 2/2 jetonu yaratılıp takılır.
- Botlar ekipmanlarının "Whenever equipped creature attacks" tetiklerini uygular.
- Mana planı önce toprakları kullanır, mana yaratıklarını (Llanowar Elves) sona bırakır.

## Genel tarama (20 Ara 2026, Fable)
Yöntem: statik lint/TDZ (6 sayfa + assets + api), async tuzak taraması, etki türü çapraz kontrolü (rules.js ↔ oyuncu/bot/açıklama), gerçek Disa destesiyle otomatik oyuncu (toprak/büyü/yetenek/saldırı/blok, her turda tutarlılık denetimi: kart toplamı, çift uid, NaN, kopuk att) + "bol mana" stres modu (30 farklı kart gerçek oyunda), 5 sayfa konsol kontrolü, XSS/admin ucu gözden geçirme.
Bulunan ve düzeltilen:
- **Cascade** beklenmiyordu → açılan kart kayboluyordu (pencere çakışması). `await cascade`, oynanmazsa alta.
- **Soru pencereleri sıraya girer** (dlgOpen/askBox): biri diğerinin üstüne yazıp cevapsız bırakamaz.
- **"this creature" kalıbı**: When this creature dies / enters or dies / attacks tetikleri (Stitcher's Supplier ölünce mill) + "~ or another creature dies".
- **Komutan ölünce** komuta bölgesine gitse de dies tetikleri çalışır.
- **Exile all graveyards** kendi mezarlığını da sürgün eder (büyünün kendisi hariç); "each opponent loses all counters"; sahte 'graveyards' wipe penceresi kaldırıldı.
- Bot ekleme çift tıklamada 6 bot oluyordu → koruma.
- Yeni oyunda bekleyen tetik/bot kartları temizlenir (null hatası).
- Bot: işleyemediği etkiyi akışta dürüstçe yazar; randgy/topLand/landfromhand/exilegy eklendi.
- Tetik kartı ham tür adı ("regrow") yerine açıklama gösterir.
Test kancası: `__edh.castCard/activate/abilsOf`. Sürücü betiği: tarayıcıda localStorage `__drv` (kalıcı değil).
Test edilemeyen: gerçek çok oyunculu (giriş gerekir) — iki hesapla elle denenmeli.

## Masa teması (20 Ara 2026)
`assets/masa-theme.css` (sayfa içi stilden sonra yüklenir, yalnız `body.ingame` + bu sayfanın pencereleri): keçe playmat dokusu + yaratık alanında silik beş-mana çarkı, deri/pirinç ray ve paneller, dövme plaka düğmeler (Cinzel), kor mücevher ana düğme (aralıklı ışık süzülmesi), can madalyonu, mana küreleri, kart üstü ışık süzülmesi + pirinç halka, saldıran/aktif oyuncu nabzı, pirinç çerçeveli menü/pencere. `prefers-reduced-motion` saygılı. Geri almak için link satırını kaldırmak yeter.

## Satır satır denetim (Fable, 22 Aralık 2026)
Yöntem: `__edh.lineReport(kart)` her oracle satırını motorun nasıl okuduğuyla döker (büyü / giriş / tetik→oto|sor|ELLE / aktif / statik?). Deste + plan kartlarının (145 kart) tamamı satır satır okundu, şüpheli her satır canlıda senaryo testiyle doğrulandı (test destesi `claude-test`, yerleşik tarayıcı; kullanıcının desteleri/oyunu yokken).
- Düzeltilenler (hepsi canlı test edildi): Chainer / Massacre Wurm çift tetik, morbid (`G.diedT`), "komutanın masadaysa", "gücü N+ girerse" (Garruk's Uprising iki satır), Archon "enters or attacks", Kozilek's Return (yalnız büyü satırı), Infested Thrinax (`G.diesTok`), Ziatora / Grist "when you do" (`sacWhenYouDo`), Six arazi seçimi, Mesmeric Orb, Ripples of Undeath, Taurean Mauler (`oppCastHook`), Pestilence, Siege-Gang Lieutenant.
- Yeni: Channel (`CHRE`, `chanCost`, menü `channel`; Boseiju/Takenuma, efsanevi yaratık indirimi), Dread Return flashback (`castfbsac`, 3 yaratık kurban), Dredge sayfa içi soru (`dredgeList/dredgeAsk/drawDredge`; `draw()` dredge varsa Promise döner, tur başı çekişi de sorar), Miracle (`miracleAsk`, turun ilk kartı), Gluttonous Hellkite (cast'te herkes X kurban, 2×kurban sayaç), "enters with N counters for each …" (`enterCounters`, masaya konduğu anda — Grave-Troll 0/0 ölmüyor), Urborg/Yavimaya elle tap menüsü (`landXT`), Plague Engineer sonrası `botSba`.
- rules.js r32: "destroy target A, B, or C" listesi; "That player may search their library…" artık kendi kütüphaneni karıştırmıyor.
- Doğrulanıp sorunsuz çıkanlar: Altar trample, Anger/Brawn, Animate Dead, Ashes of the Fallen / Conspiracy / Maskwood + Disa, Escape, Flashback (Looting), Icetill (mezarlıktan arazi, ek arazi), Necrogoyf, Liliana +1, Sawhorn Nemesis, Barrowgoyf, Garruk −3, Six retrace.
- Bilinen eksik: Path of Ancestry scry, Deflecting Swat (yığın), Shifting Woodland kopya, dredge ile "kart çektiğinde" tetiklerinin ayrımı; gerçek çok oyunculu (giriş gerekir) test edilmedi.

## Örnek desteler (23 Aralık 2026)
- `assets/samples.js` → `window.EDHSamples {LIST, make(f), html(lang)}`. 10 resmi Commander hazır destesi (elf, ejderha, zombi, vampir, melek, dinozor, merfolk, korsan, sincap, Disa). `make` desteyi `/api/import?precon=` ile alır, `km-decks-v1`'e yazar (`sample:<dosya>` alanı; aynı örnek ikinci kez indirilmez), giriş varsa `decks` tablosuna upsert eder.
- Gösterildiği yerler: `/masa/oyun/` tek kişilik başlangıç ekranı (deste yoksa ana seçenek, varsa açılır bölüm), çok oyunculu masa başlangıcı (`mpStart`: seçince `table_seats.deck_id` güncellenir), lobi `deckSel` (deste yoksa; `#dkbox` yerinde seçim kutusuna döner).

## Bot zekâsı (23 Aralık 2026)
- `botAttackPlan`: her rakip için beklenen hasar (kaçamayanların en büyükleri bloklanır varsayımı); ölümcülse hepsiyle girer (`plan.lethal`); değilse puan = hasar×2 + rakibin masa gücü×0.5 (+düşük can). Saldıran seçimi: bloklanamayan / güvenli / kârlı takas (%70) + kalabalık üstünlüğünde ucuz yaratıklar. Savunma: rakiplerin masa gücü ≥ canının %60'ı ise 1, ≥ canı ise 2 blokçu evde kalır.
- `autoBlock` (bot savunurken, kullanıcı saldırısında da): öldürüp sağ kalan → sağ kalan duvar → değeri düşük yaratıkla takas → büyük saldırana çift blok → ölümcül ya da (can ≤20 ve hasar ≥ canın yarısı) ise ucuz yaratıkla feda. Yardımcılar: `cVal`, `diesTo` (deathtouch, first strike, indestructible).
- `botEquip` (takılmamış ekipmanı Equip bedeliyle en güçlü yaratığa), `botWalkers` (turda bir sadakat yeteneği; sadakat `c.ct`), `botDiscard` (7'ye inerken fazla arazi / oynanamayan pahalı kart).
- Hâlâ yok: botların anlık (instant) tepkisi, yaratıkların genel aktif yetenekleri, aynı turda birden çok rakibe saldırı.

## Deste taraması (24 Aralık 2026): Graveyard Overdrive + alınan 22 kart, 113 kart
Her kart canlıda senaryo ile denendi (yaklaşık 90 senaryo). Bulunan ve düzeltilenler:
- Kütüphaneden aranıp mezarlığa konan kartlar (Buried Alive, Jarad's Orders) ve surveil artık `gyput` ateşliyor + `gyStamp` → Disa tetikleniyor.
- Jarad's Orders `dest:'splitHG'` (ilk seçilen ele, ikinci mezarlığa). Fauna Shaman "Discard a creature card" bedeli (aktif yetenek atma bedeli tür filtresi). Bone Shards "kurban et ya da kart at" (`addCostPick`). Riveteers Charm `edict.great` (en yüksek mana değeri). Riveteers Overlook girişte kurban. Tempt with Mayhem kopyalanacak büyü yoksa iade.
- Selvala mana yeteneği (`addmanaX`, renk dağıtma penceresi). Garruk, Apex Predator −3 can kazancı (`remove.gainT`). Insidious Roots jeton menüsünde mana. X bedelli aktif yeteneklerde X tek kez sorulur (`actX` → `src.xv`). Jeton anahtar kelimeleri metinden (`token.kws` → `kw2`; Beast deathtouch).
- Bilinen küçük eksikler: Exotic Orchard beş rengi de sunuyor; Myriad Landscape "aynı arazi türü" şartını denetlemiyor; Demolition Field / Assassin's Trophy sonrası bot arazi aramıyor; Coram'ın mezarlıktan oynatması yalnız kendi mezarlığın ve ana evrede.

## Bot deste gücü (24 Aralık 2026)
- `/api/import?precon=<f>&up=N` ve `upgrade()` destenin EDHREC sırası en kötü N arazi-dışı kartını çıkarır; yerine `staples(ci)` (Scryfall, EDHREC sırası; renk kimliği başına 12 sa bellek) listesinden temizlik %27, mana taşı %13, arazi arama %13 (yeşilse), kart çekme %13, 1 toplu temizlik, kalanı gücü 4+ ve bedeli 5- yaratık koyar. Counterspell alınmaz (botlar kullanamıyor). Yanıtta `up, upAdd, upCut`.
- Masa: bot penceresinde "⚡ Güç" seçimi (`UI.bpow`: 0 / 12 / 22 / 99=Ultra / 100=Mega; varsayılan 12). Mega: `(`UI.bpow`: 0 / 12 / 22 / 99=Ultra; varsayılan 12)up=45&mega=1` → aynı kategoriler ama fiyat eşikli (usd>=3..10) kartlar. Ultra: up=30. Botlar her seviyede aynı kurallarla oynar (ek kart ya da arazi yok; kullanıcı isteği). Bot deste adına ⚡ eklenir, giren/çıkan kartlar "Ne oldu, neden?" listesine yazılır.

## Akıllı botlar (24 Aralık 2026) — yalnız Ultra (bpow 99) ve Mega (100): `b.smart`
- `botActivate(b,after)`: bedeli yalnız mana/{T} olan, etkisi `botFxText` ile uygulanabilen aktif yetenekler (turda kalıcı başına 1, en çok 5). Savaştan önce yalnız gücü <2 yaratıklar ve yaratık olmayanlar; savaştan sonra hepsi.
- Aynı savaşta birden çok rakibe saldırı: `botAttackPlan(b,skip,usedC)` ilk hedeften sonra kalan yaratıklarla başka oyunculara (en çok 2 ek). Vigilance'lı yaratık ikinci kez saldırmaz (`usedC`).
- `botRespond(b,atk,aid)`: saldırıya uğrayan akıllı botun elinde Instant yaratık temizliği ve açık manası varsa bloklardan önce en tehlikeli saldıranı hedefler (`b._force` → `botPickPerm`). Kullanıcı saldırısında ve bot→bot ana saldırısında.
- `isInstRm`: akıllı bot Instant temizliği, masada büyük tehdit (güç ≥5, değer ≥5 ya da komutan) yoksa 2 tura kadar elinde tutar ve o kadar manayı açık bırakmaya çalışır (−30 puan).

## Kâbus seviyesi + kart düzeltmeleri (24 Aralık 2026)
- `bpow=101` "☠ Kâbus": Mega desteler + `b.smart` + `b.hunt`. `hunt`: insan oyuncu hayattayken `botAttackPlan` yalnız insanlara saldırır, `botPickPerm`/`bestTarget` insan kalıcılarına +60 puan verir (`huntB`, `isHum`). "each opponent" etkileri (`foesOf`) değişmedi.
- Mega kart çekme kotası %9 → %16 (api/import.js), istemci `mega=3`.
- Necrogoyf: bakım atışı tur başında çekilen kartı kapsamaz, el boşsa atış yok, "Geç" düğmesi yok (`pickCards` `must`, `cleanupN(n,src,list,must)`).
- Escape: sürgün bedeli büyüden (ve cascade'den) önce ödenir; büyü iptal olursa kartlar mezarlığa döner.
- Canlı ölçüm (ben hiç oynamadan, 3 bot): Mega'da botlar birbirini de dövdü (tur 6'da bir bot 5 canda); Kâbus'ta tur 8'de ben 3 canda, botlar 40/40/37.

## Kartlarıma bak paneli + mill tetikleri (24 Aralık 2026)
- Tüm karar pencerelerinde (`askBox0` ve `dlgOpen`) altta "👁 Kartlarıma bak": `peekAdd`/`peekFill`; el, masa (arazisiz), mezarlık, komuta bölgesi küçük kartlar; tıklayınca kart metni (çeviri varsa Türkçe) pencerenin içinde. Pencere kapanmaz, oyun hamlesi yapılamaz.
- `trigMillOnly(t)`: zorunlu, seçimsiz, yalnız mill yapan tetikler (Stitcher's Supplier ölünce) "sor" modunda da 2 sn sonra kendiliğinden uygulanır. Var olan `trigAuto` (hızlı mod) değişmedi.

## Treasure ile ödeme (24 Aralık 2026)
- `planFor`: arazi/taş yetmezse `treSrcs()` (tap'siz Treasure jetonları) en az sayıda eklenir; `applyPlan` kullanılan Treasure'ı kurban eder, log düşer. Menüde `💰×n` görünür, `availN` Treasure'ları sayar. Arazi yetiyorsa Treasure harcanmaz.

## Savaş kaydı (24 Aralık 2026)
- `G.cb={id,hit,n,lock}`, `cbId()` = tur + ek savaş sayısı. Bir savaşta: saldırılan oyuncu hedef listesinden çıkar, saldırmış yaratık (`c.atkC`, vigilance dahil) tekrar saldıramaz. Farklı oyunculara ayrı ayrı saldırı aynı savaşın parçası sayılır.
- "attacks alone" / Exalted yalnız savaşın ilk bildiriminde tek saldıran varsa işler (`notAlone`); işlediyse o savaşta başka saldıran eklenemez (`lock`). Ek savaş (`G.xc`) yeni kayıt açar.

## Kural paketi r37–r40 (24 Aralık 2026 gece)
Ölçüm (`__edh.lineReport`, EDHREC ilk 2.100 kart, 4.322 satır): otomatik/yarı otomatik 1.878 → 2.160; eşleşmeyen tetik 277 → 113; "elle" 121 → 93. 1.466 "statik" satırın çoğu mana/tap'li girme gibi zaten işlenen satırlar; ayrı ayrı sayılmadı.
- **Olay tetikleri** `EV2` + `fire2(ev,ctx)`: rakip büyüsü (ocast), oyuncu büyüsü (pcast), kart çekme (ydraw/odraw, 2. kart), can (ygain/ylose/olose), rakip yaratık/arazi girişi, jeton, artifact/enchantment girişi, kurban, discard, masadan mezarlığa, ana evre başı (m1), rakip bakımı/tur sonu, saldırıya uğrama. `evWatch()` her render sonunda can ve masa farkından olay üretir; G nesnesi değişince (geri al, yeni oyun) sessiz eşitlenir.
- "unless that player pays {N}": `botTax` (bot artan manası varsa öder); gerçek oyuncuda "ödedi mi?" sorulur. "only once each turn": `onceOk`. "you may pay {N}. If you do": `PAYIF`. "When you cast this spell": castCore. `Whenever you cast a <tür> spell` artık türü süzer.
- **Bedeller**: Convoke, Improvise, Delve (`castHelp`/`helpPlan`), Affinity, Undaunted, koşullu indirim; `altCosts`/`castAlt`: Evoke, Dash, Blitz, Warp, Spectacle, Overload, Morph/Disguise, Suspend, pitch (Force of Will), Flare. Storm, Rebound, Jump-start, Pact bedeli.
- **Kalıcılar**: Saga (`sagaStep`), Class (`KOL`, `classUp`), cumulative upkeep, echo, vanishing/fading (`upkExtra`), phase in, City's blessing, mana artıranlar (`manaPlus`), Propaganda türü saldırı vergisi (`atkTax`).
- **Savaş**: bot planeswalker'ına saldırı (hedef `pw|bot|u`, `PWATK`), botlar senin planeswalker'ına saldırır; kaçınma (`evades`: can't be blocked, fear, intimidate, skulk, shadow, horsemanship, landwalk).
- Tur sonu: "Turu bitir" ana evreden basılsa da end step tetikleri çalışır (`G.endF`). Ekstra tur `G.xt`.
- Yeni etki türleri `runFx2` (rules.js sonunda ikinci `R.effects` sarmalayıcısı). Oyuncu sayaçları `G.pc` (energy, experience, rad, ring, zindan) + `pcDlg`.
- Düzeltmeler: "destroy all Humans" her şeyi yok ediyordu (`targetsFor` tür süzgeci); yeni oyunda önbellekte olmayan kart verisi hiç yüklenmiyordu (newGame → fillImages, istekler sıralı, vazgeçmeden tekrar); verisi gelmemiş kart oynanınca mezarlığa gidiyordu (castCore koruması); kısa adlı efsaneler (Loran) tanınmıyordu (`KO`).

## Tam manuel (Pro) masa (24 Aralık 2026)
- `G.man` / `MANU()`; tercih `UI.man` (başlangıç ekranında kutu, oyunda 🛠 düğmesi, istenen an geçiş). Açıkken: ödeme, zamanlama, tetik, giriş etkisi, SBA, legend rule, madness sorusu, tur başı untap/çekme yok. `UI.manut`: oto untap + çek (varsayılan kapalı).
- Sol tık tap/oyna, sağ tık `manMenu`, sürükle-bırak, klavye kısayolları (⌨ ? penceresi), evre çubuğu tıklanır, bot kartı menüsü `manOppMenu`, bot canı `data-olf`.
- Çok oyunculu: rakipten gelen otomatik etki (`applyFx`) manuel oyuncuya önce sorulur; `pub()` `man` bayrağını yayar, rakip kutusunda 🛠 görünür. GERÇEK ÇOK OYUNCULU TEST EDİLMEDİ (giriş gerekir).
- Botlar kendi turunu ve savaş hasarını yine otomatik yapar.

## Bilinen eksikler
Yığında hedef değiştirme (Deflecting Swat), botların büyüsüne tam yığın cevabı, zindan odaları ve Yüzük yetenekleri (sayaç var, etki elle), day/night dönüşümü (işaret var), Mutate, Bestow, Spree/Escalate/Bargain/Gift ek bedelleri, hideaway, kopya büyüde yeni hedef.

## Arazi mezarlığa gitmesi (25 Aralık 2026)
Manuel modda kart verisi yüklenmeden tıklanan kart (`KT` boş) kalıcı sayılmayıp mezarlığa gidiyordu; `manCast` artık veri gelmeden oynatmaz. Tap'li giren arazide açıklama mesajı çıkar.

## Araştırma: kamerayla kart tarama + ortak sohbet (25 Aralık 2026) — ONAY BEKLİYOR, kod yok
- Tarama: tarayıcıda çalışan açık kaynak CollectorVision (HanClinto; Cornelius köşe + Milo gömme, ONNX WASM; ~9,6 MB model + ~28 MB katalog + kimlikler, önbelleğe alınır). Lisans AGPL-3.0; ticari lisans ayrı; ticari olmayan projeye sahibi ücretsiz izin veriyor (issue #66). Sitemizin kaynağı AGPL değil → kullanmadan önce izin/lisans netleşmeli.
- Demo sayfasında 20 yapay bozulmuş kartla deneme (gerçek kamera DEĞİL): sonuçlar sohbette; kare başı ~355 ms (PC, WASM).
- Scryfall: kart verisi paywall arkasına konamaz; toplu veri günlük; görseller bozulmadan gösterilir.
- Sohbet: Supabase Realtime (ücretsiz: 200 eşzamanlı bağlantı, ayda 2 milyon mesaj, 100 mesaj/sn). Plan: sql/07_chat.sql (genel oda + arkadaş DM + masa sohbeti), kötüye kullanım: hız sınırı, şikâyet, engelle, admin sil/sustur.

## Kart tarama + Koleksiyon + fiyat takibi (25 Aralık 2026)

Karar: ücretsiz, sitenin içinde. Sohbet (ortak oda) henüz yapılmadı, sırada.

**/tara/** (AGPL-3.0 bölümü; ayrı tutulur, küçültülmez, `KAYNAK.txt` + `cv/LICENSE`)
- CollectorVision (HanClinto) commit 5b562f4: `cv/scanner.worker.mjs`, katalog v2 (canlı yayından iner, IndexedDB'de saklanır, ~115 bin baskı), ONNX Runtime 1.24.3, modeller `cv/assets/models`.
- `vercel.json`: `/tara/` için COOP same-origin + COEP credentialless (çok iş parçacıklı WASM).
- Kamera → 2 kare üst üste aynı kart + skor ≥0,6 → sormadan ekler (hızlı mod); 0,5–0,6 arası ya da hızlı mod kapalıyken sorar. Foil, baskı değiştir, adet, fotoğraftan okutma.
- Sitenin geri kalanıyla yalnız `localStorage` `km-scan-v1` üzerinden konuşur. Lisans sınırı bu; tarayıcı kodunu başka sayfaya KOPYALAMA.
- Lisans isteği gönderildi: github.com/HanClinto/CollectorVision/issues/72 (25 Aralık 2026, desmindai-stack hesabından). Yanıt bekleniyor; gelene kadar AGPL düzeni aynen kalır. Yazar benzer isteklerde Fastweb-Single dedektörünü önermiş (telefonda daha hızlı) — lisans gelince değerlendir.

**/koleksiyon/** (bizim kod)
- `km-col-v1` (kartlar: Scryfall baskı id, adet, foil), `km-colp-v1` (günlük fiyat), `km-colb-v1` (karşılaştırma tabanı, ≥14 günde yenilenir), `km-colh-v1` (günlük değer), `km-np-v1` + `km-deckh-v1` (deste fiyat/geçmiş).
- Fiyat: Scryfall `/cards/collection` (75'lik, 520 ms arayla), günde bir. TL = USD × günlük kur.
- Sekmeler: Kartlar, Destelerim (değer, sende var/eksik, eksikleri kopyala), Fiyatı değişenler.
- İçe aktar: ManaBox / Moxfield / Archidekt CSV + metin listesi (set+numara ad ile doğrulanır). Dışa aktar: ManaBox CSV, Moxfield CSV, fiyatlı CSV, metin.
- Hesap: `sql/07_collections.sql` (tablo `collections`). Çalıştırılmadıysa koleksiyon yalnız cihazda kalır, paylaşım linki `/koleksiyon/?u=<uid>` çalışmaz.

**Canlı test (pano, sentetik görüntü):** 16/16 kart adı doğru, 13/16 baskı doğru, kare başı ~0,2–0,3 sn. Tarama → koleksiyon, fiyat, içe/dışa aktarma gidiş-dönüş, deste değeri, fiyat değişimi, telefon görünümü geçti.
**Test edilmedi:** gerçek telefon kamerası, iPhone Safari, girişli hesap eşitlemesi ve paylaşım linki (SQL + giriş gerekir), taranan kartı desteye ekleme.

### Koleksiyon klasörleri (25 Aralık 2026)
- Kartın üstünde klasör adı (`it.b`); aynı baskı birden çok klasörde ayrı adetle durabilir. Boş klasörler `COL.bn` (yalnız cihazda). SQL değişikliği yok.
- Kartlar sekmesi: Klasör / Set / Tek liste görünümü; her grup başlığında kart sayısı ve değer. 📁 ile tek kart (adet seçerek), "Çoklu seç" ile toplu taşıma. Klasör: yeniden adlandır, listeyi kopyala, sil (kartlar Klasörsüz'e döner).
- Tarama, kart ekle ve içe aktarmada hedef klasör seçilir; ManaBox CSV'deki "Binder Name" sütunu klasör olur.
- Canlı test: klasör aç, tek/toplu taşıma, set görünümü geçti. Test edilmedi: girişli eşitleme.

## Ortak sohbet (25 Aralık 2026)
- `assets/chat.js?v=c2` (app, koleksiyon, arkadaslar, masa, masa/oyun). Sağ altta 💬 düğmesi; oyun masasında düğme üst çubukta (`EDHCHAT_NOFAB`). `data-chat="genel|masa:<id>|dm:<uid>"` taşıyan her öğe o odayı açar. `/tara/` sayfasında yok (AGPL sınırı).
- Odalar: `genel`, `masa:<masa id>` (yalnız o masada oturanlar), `dm:<uid>:<uid>` (yalnız kabul edilmiş arkadaşlar).
- `sql/08_chat.sql`: chat_messages, chat_admins, chat_mutes, chat_blocks, chat_reports; tetikleyici: 10 sn'de 5 / dakikada 20 mesaj sınırı, susturma, engel, arkadaşlık kontrolü, 500 karakter; genel 30 gün, masa 7 gün sonra silinir. Yönetici = ilk kayıt olan hesap.
- Mesaja dokun: sil (kendi / yönetici), bildir, engelle, 24 saat sustur (yönetici). Bildirimler `chat_reports` tablosunda; yönetici ekranı YOK, Supabase'den bakılır.
- Test: yalnız sahte sunucu katmanıyla arayüz (oda sekmeleri, gönderme, hata, canlı mesaj, rozet, sil/bildir/sustur). **Gerçek Supabase ile hiç denenmedi** (panoda giriş yok): SQL, RLS, Realtime, hız sınırı kullanıcı testine bağlı.
- 25 Aralık 08:55 (İstanbul): `07_collections` ve `08_chat` SQL'leri çalıştırıldı. Girişsiz doğrulandı: 5 sohbet tablosu + `collections` var, girişsiz okuma 0 satır, girişsiz yazma tetikleyicide reddediliyor (`auth`), `chat_can` girişsize kapalı. Girişli akış (gönderme, canlı mesaj, hız sınırı, özel mesaj, koleksiyon eşitleme, paylaşım linki) kullanıcı testini bekliyor.

## Okunur kartlar (26 Aralık 2026)
- `#prev` önizlemesi artık her kartta çalışır: el, masa, bot kartları, seçim / saldırı / blok / mezarlık pencereleri. `popover="manual"` ile pencerelerin üstünde açılır; fare kartın olduğu tarafın tersine konur. Büyük görsel + altında ad, güncel güç/dayanıklılık, tür ve kart metni (Türkçe çevirisi önbellekteyse o).
- Seçim pencereleri: kartlar 110 → 150 px, pencere 1240 px'e kadar, `miniC` güncel G/D rozeti basar (`ppOf`).
- Dokunmatik / dar ekran: kartların köşesinde 🔍; kartı seçmeden büyütür, başka yere dokununca kapanır.
- Test (masaüstü pano): hedef penceresinde 8 kart, rozetler, fareyle önizleme sol/sağ. Dokunmatik 🔍 yolu gerçek telefonda denenmedi.

## Tek bildirimde birden çok oyuncuya saldırı (26 Aralık 2026)
- Saldırı penceresinde (2+ rakip, 2+ saldıran varken) her kartın altında hedef listesi (`[data-at]`). `atkGo()` hedefe göre gruplar, `doAttack({us,tg,total})` ile sırayla çözer. `total>1` ise "tek başına saldırı" / Exalted işlemez, `CB.lock` kurulmaz.
- Tek yaratık seçiliyken ve masada alone/Exalted kaynağı varken toplam satırında uyarı çıkar.
- Canlı test (3 bot): 3 yaratık 3 ayrı bota → 38/38/37, kilit yok; Exalted kaynağı + 2 yaratık 2 hedef → bonus yok, üçüncü hedefe devam edilebiliyor. Goad ile çoklu hedef ve gerçek çok oyunculu masa denenmedi.

## Deste deste kural çalışması (26 Aralık 2026'da başladı)
Kullanıcı isteği: hazır desteleri sırayla al, her kartın aksiyonu ve tetiği uygulanabilir ve takip edilebilir olsun. "Hobbit" = Food and Fellowship (LTC) olarak yorumlandı.

**Yöntem (her deste için aynı):**
1. Panoda `/api/import?precon=<dosya>` ile desteyi `claude-test` olarak yükle, oyunu başlat, kart verisi inince her kart için `__edh.lineReport(ad)` çalıştır.
2. `giriş:∅`, `aktif:∅`, `mod:∅`, `TETİK-YOK`, `ELLE:∅`, `statik?` satırlarını listele; "ok" görünenleri de metinle karşılaştır (ayrıştırıcı eşleşmesi doğru etki demek değildir).
3. Genel kalıp ise kural motoruna, karta özgüyse `CXL` tablosuna (masa/oyun, "Kart özel kuralları") ekle. Kancalar: `cxFor` (tetik), `cxEtb` (giriş), `cxAct` (etkinleştirme), `ltbFire`, `devourAsk`, `ifOk` (eğer şartları), `tokCost`.
4. Her eklenen kuralı canlıda senaryoyla dene, sonucu buraya yaz.

**Sıra:** LTC (Food and Fellowship ✅, Riders of Rohan, Elven Council, The Hosts of Mordor) → örnek deste listesindeki 10 deste → bot seçeneklerindeki desteler → kalan hazır desteler (toplam 208) yeniden eskiye.

### 1. Food and Fellowship (LTC) — 87 kart
Eklenen genel kurallar: bu tur kazanılan can sayacı (`G.lg`), "if you gained N or more life this turn" ve "if you don't control a X" şartları tetik anında denetlenir (şart yoksa tetik çıkmaz, varsa seçimsizler kendiliğinden çözülür); "kazandığın can kadar" (that many) tetikleri; can kazanımını artıran statik (+1); "When ~ leaves the battlefield" tetikleri; Devour; saldıran yaratığa uçma verme; "… adlı yaratığın savaş hasarı verdiği rakipler" kaydı (`G.hitBy`); Food'un bu tur girip girmediği; sayaç başına anthem; "gücü daha düşük yaratıklar bloklayamaz"; "enters with twice X"; jeton eserlerin (Food, Treasure…) kurban bedelinde eser sayılması; Food yeteneğini ucuzlatan kart.
Canlı senaryo testi GEÇTİ: The Gaffer, Gwaihir (uçma + tur sonu kuş), Gollum (tur sonu can kaybı), Frodo (Yüzük, taşıyıcı), Sam (Food {1}), Bilbo (+1 can), Prize Pig, Treebeard (sayaç), Motivated Pony (+3/+3 ve untap), Rapacious Guest (Food + ayrılınca can kaybı), Feasting Hobbit (Devour Food), Great Oak Guardian, Assemble the Entmoot (X = kazanılan can), Lobelia (giriş sürgünü, iki mod), Call for Unity.
Eklendi ama DENENMEDİ: Shire Shirriff (jeton kurban et → sürgün), Well of Lost Dreams (X öde X çek), Banquet Guests (2X sayaç), Toxic Deluge (X can bedeli), Feasting Hobbit'in bloklanma kuralı.
YAPILMADI: Field-Tested Frying Pan'in tırnak içindeki can kazanma tetiği, Gwaihir kuş jetonunun kendi saldırı tetiği, Hithlain Rope (kurban edilemez + el değiştirme), Landroval çoklu hedef bildirimiyle, Frodo'nun Yüzük'ten gelen ek yetenekleri (ayartma sayısına göre taşıyıcıya gelen yetenekler).

Eksik kapatma (27 Aralık gece): canlıda geçti: Shire Shirriff, Well of Lost Dreams, Banquet Guests (2X), Toxic Deluge (can bedeli iki kez alınıyordu, düzeltildi), Landroval, Hithlain Rope (kart çek + sağdaki oyuncuya geçer), Gwaihir'in kuş jetonu ve saldırı tetiği, Field-Tested Frying Pan (Halfling jetonuna takılma, can kazanınca +X/+X). Feasting Hobbit'i gücü düşük yaratık bloklayamıyor. Kalan: yalnız Frodo'nun Yüzük'ten gelen ek yetenekleri. Sıradaki: 2. Riders of Rohan.

## Kalıcı katalog (26 Aralık 2026; 27 Aralık 16:20 İstanbul'da DOLDURULDU)
- Amaç: hazır deste listeleri ve kart verisi dış kaynağa (MTGJSON, Scryfall) bağlı kalmasın.
- `sql/09_catalog.sql`: `precon_decks` (f, name, set_code, year, commanders, cards, info, ci) ve `card_data` (name, oracle_id, data). Herkes okur, yalnız sunucu (SUPABASE_SECRET_KEY) yazar.
- `api/import.js`: `?precon=` önce veritabanına bakar, yoksa MTGJSON; `?precons=1` MTGJSON kesilirse veritabanındaki listeyi verir; `?sync=<1-6>&from=<sıra>` o aralıktaki desteleri ve kartlarını yazar; `?stat=1` sayıları verir.
- Yapılacak (SQL çalışınca): panodan `?sync=5&from=0,5,10…` ile 208 desteyi doldur, `?stat=1` ile doğrula. Sonraki adım: masa kart verisini önce `card_data`'dan okusun.
- Doğrulandı: sunucu anahtarı çalışıyor, tablo yokken eski yol bozulmadı.
- 27 Aralık: SQL çalıştırıldı, `?sync` ile 208 deste yazıldı. Doğrulama (veritabanından sayım): 208 deste, 6.638 kart, destelerdeki 17.404 kart satırının hepsinin verisi var, eksik 0, boş deste 0.
- Masa artık kart verisini önce `card_data`'dan okur (`fillFromDb`), bulamadığını Scryfall'dan. Canlı test: boş önbellekle Riders of Rohan açıldı, 84/84 kart 2 veritabanı isteğiyle geldi, Scryfall'a toplu istek 0.
- Yeni set çıkınca: `?sync=4&from=0…` yeniden çalıştırılır (tekrar çalıştırmak zararsız). Kullanıcı destelerindeki katalog dışı kartlar hâlâ Scryfall'dan gelir ve veritabanına yazılmaz.
- Deste deste kural çalışması: sıradaki Riders of Rohan. Rapor alındı; ana eksik Monarch kuralları (monarch'ın tur sonu kart çekmesi, hasarla el değiştirmesi, "if you're the monarch" şartları), Aragorn, Champions of Minas Tirith, Gimli, Faramir, Crown of Gondor, Frontline Medic (Battalion), Selfless Squire, Flamerush Rider, Call for Aid, Taunt from the Rampart, Marshal's Anthem, flashback satırları. Kullanıcı sırayı kendisi söyleyecek.

### 2. Riders of Rohan (LTC) — 84 kart (27 Aralık 2026)
Eklenen genel kurallar: "if you're the monarch" / "if there is no monarch" şartları; bu tur giren kalıcı kaydı (`G.ent`, `entThis`); efsanevi yaratık giriş tetikleri (`etbleg`); Battalion; exert; "saldıranlar menace kazanır"; "X ya da başka bir <tür> girince hedef yaratık <yetenek> kazanır" (`etbkw`); bloklayamama (tüm masa `G.nbAll`, tek yaratık `nbT`, "gelecek turuna kadar" `nbU`); "masadan ayrılana kadar sürgün" ve "rakip monarch olana kadar sürgün" geri dönüşü (`exd`, `exdReturn`, `cxAfterEtb`); büyü kancası `cxSpell`; "target player becomes the monarch"; monarch'ın tur sonu çekişine ek kart (Archivist); komutan yaratıklara anthem; seçilen tür anthem'i (Door of Destinies, Vanquisher's Banner hiç uygulanmıyordu); "for each other <tür> you control" sayımı; blink sayaçları sıfırlar; rakip hedefli tap kendi yaratığını göstermez.
Canlı senaryo testi GEÇTİ: Éowyn (şart yokken tetik yok / 2 jeton / 6 Human'da kart), Gimli, Faramir, Théoden, Aragorn (monarch iken blok yok), Frontline Medic, Frontier Warmonger, Combat Celebrant (exert + ek savaş), Banishing Light (sürgün → geri dönüş), Palace Jailer (rakip monarch olunca geri dönüş), Taunt from the Rampart, Forth Eorlingas! (hasar sonrası monarch), Call for Aid, Bastion Protector (+2/+2), Dearly Departed, Éomer (3 sayaç, monarch, gücü kadar hasar), Gilraen (blink), Door of Destinies, Archivist of Gondor (monarch 2 kart), Lossarnach Captain.
Eklendi ama DENENMEDİ: Crown of Gondor'un monarch tetiği, Denethor'un yeteneği, Fiend Hunter geri dönüşü, Faramir tur sonu jetonları, Court of Ire.
YAPILMADI: Champions of Minas Tirith (rakip X ödemezse saldıramaz), Harsh Mentor, Flamerush Rider (kopya jeton), Marshal's Anthem (multikicker), Heirloom Blade, Humble Defector (el değiştirme), Verge Rangers, Lost to Legend, Herald's Horn, Fealty to the Realm, Selfless Squire (hasar önleme), Bastion Protector'ın indestructible kısmı, Call for Aid'in "o oyuncuya saldıramazsın" kısıtı, Shared Animosity doğrulaması.

Eksik kapatma (27 Aralık gece), canlıda geçti: Crown of Gondor, Denethor, Fiend Hunter (geri dönüş), Faramir jetonları, Court of Ire (monarch'ta 7 hasar; önceden hep 2 idi), Champions of Minas Tirith (gerçek bot turunda), Flamerush Rider, Marshal's Anthem (Multikicker), Heirloom Blade, Humble Defector, Verge Rangers, Lost to Legend, Selfless Squire (hasar önleme + sayaç), Bastion Protector. Kodlandı, denenmedi: Call for Aid "o oyuncuya saldıramazsın". Yapılmadı: Harsh Mentor, Fealty to the Realm (kontrol geçişi), Flamerush Rider'ın Dash'i.

### 3. Elven Council (LTC) — 27 Aralık 2026

Konu: oylama (Will of the council / Council's dilemma / Secret council), scry, Elf sayaçları.

Yeni altyapı (masa/oyun/index.html, "Kart özel kuralları" bloğu):
- `voteRun(sn,opts,{secret,bot})`: oyuncu seçer, botlar rastgele ya da `bot(b)` tercihine göre oy verir, sonuç günlüğe ve toast'a yazılır, ardından `voteDone` çalışır.
- `voteDone`: "Whenever players finish voting" (Erestor of the Council, Model of Unity).
- `cirdanVote`, `cxScry` ("Whenever you scry" — Celeborn), `allHands`.
- CXL: galadriel, cirdan (saldırı), atkme2 (Mirkwood Trapper), flyall (Song of Eärendil III).
- cxSpell: Travel Through Caradhras, Plea for Power, Sail into the West, Trap the Trespassers (stun), Raise the Palisade, Devastation Tide, Genesis Wave.
- cxEtb: Elrond of the White Council, Círdan. cxAct: Haldir.
- evWatch: Arwen (giren yaratığa Arwen'in toughness'ı kadar sayaç; giren kartın kendi statiği sayılmaz).
- enterCounters: Realm Seekers (X = bütün ellerdeki kart sayısı).
- Bot untap: stun sayacı varsa untap yerine sayaç düşer.
- rules.js r41: "Create A token and B token" iki jetonu da üretir (önceden yalnız ilki); `with flying` yalnız ait olduğu jetona yazılır.
- KO: virgülsüz efsanevi adlarda ilk kelime tam ada çevrilir (Legolas Greenleaf → "Legolas").

Canlıda geçenler: Galadriel (eşitlik → guidance), Erestor, Model of Unity, Celeborn, Círdan (giriş + saldırı tetiği), Elrond, Arwen, Haldir, Realm Seekers, Legolas, Radagast, Song of Eärendil I-II-III, Travel Through Caradhras, Plea for Power, Sail into the West (return), Trap the Trespassers, Raise the Palisade, Devastation Tide, Genesis Wave (giriş etkileriyle), Mirkwood Trapper (olay elle tetiklenerek).

Denenmedi: Galadriel dominion kolu (Yüzük + sayaç), Sail embark kolu, Plea time kolu, Círdan'da oy almayanın kalıcı koyması, botun stun'dan çıkışı, gerçek bot saldırısında Mirkwood Trapper.

Yapılmadı: Mirkwood Trapper ikinci yetenek (başkasına saldırana +2/+0), Gandalf Westward Voyager (rakip üst kart açma), Radagast ward {1}, Inscription of Abundance kicker, Mystic Confluence (üç mod), Miracle, Undaunted, Islandcycling, Lignify, Elrond "sahibine saldıramaz" kısıtı, Trap/Elrond/Círdan'da botların akıllı oyu (şimdilik rastgele ya da basit tercih).

Eksik kapatma (27 Aralık gece), canlıda geçti: Mirkwood Trapper (iki yetenek), Gandalf Westward Voyager, Radagast (jeton + ward), Lignify, Inscription of Abundance kicker, Mystic Confluence (üç seçim, tekrar edilebilir), Elrond (alınan yaratık sahibine saldıramaz işareti). Galadriel dominion ve Sail embark kolları da geçti. Kalan: botların akıllı oyu, Plea for Power time kolu (oylamada çoğunluk çıkmadı).

### 4. Reign of Dragons (FDC) — 27 Aralık 2026

Genel düzeltmeler: "another nontoken <Tür> enters" tür denetimi (Lathliss bir Saga girince tetikleniyordu); "Each <Tür> you control enters with an additional +1/+1 counter" (Dragonstorm Globe; kart kendine sayaç koyuyordu); tetiklerde "where X is the number of <şey>" sayımı (`runEffects` başı); "deals N damage to each creature and each opponent" (rules.js `oppP`); "target creature an opponent/defending player controls" yalnız rakip yaratıkları gösterir (rules.js `opp`, r43); `ATKH` saldırı kancası (hedef + saldırana ekleme); `KOL` seçilen modu okur (Siege kartları: "choose Khans or Dragons").
CXL: typeatk ("Whenever a <Tür> you control attacks", saldıran tür sayısı kadar), dethrone, nogi, lieutatk (+ `anthem` Lieutenant +N/+N), packdragon (Minion of the Mighty), horn (Herald's Horn upkeep), discdraw (saga). cxSpell: "deals N damage to each non-<Tür> creature". evWatch: flying ile girene haste (Dragon Tempest).
Canlıda geçenler: Dragonstorm Globe, Dragon Tempest (X=1,2,3… ve haste), Lathliss, Crucible of Fire, The Elder Dragon War I-II-III, Breath Weapon, Outpost Siege (seçim + Khans), Utvara Hellkite (7 saldıran Dragon → 7 jeton), Scourge of the Throne (dethrone artı/eksi durum), Nogi, Tyrant's Familiar, Minion of the Mighty (Parapet Thrasher saldırır halde girdi), Herald's Horn (yalnız "almadı" kolu).
Denenmedi: Outpost Siege Dragons modu, Atsushi ölüm modları, Herald's Horn "aldı" kolu, Tyrant's Familiar hedef süzgeci (r43 sonrası).
Yapılmadı: Parapet Thrasher, Thunderbreak Regent, Leyline Tyrant, Spit Flame, Breaching Dragonstorm, Thundermane Dragon, Cursed Mirror, Goddric.

### 5. Calling All Angels (FDC) — 27 Aralık 2026

Genel: `staticKw` genişledi ("Other Angels you control get +1/+1 and have lifelink", "Other creatures you control with flying have indestructible", "Nontoken creatures … have vigilance", Lieutenant satırındaki "creatures you control have …"); `anthem` nontoken süzgeci ve "gets +N/+N as long as you have N or more life"; tür sayaç kuralı "for each <Tür> you already control" (Giada) ve "of the chosen type" (Metallic Mimic); cxFor tetiğe giren kartı (`cu`) yazar; evWatch "Whenever you put one or more +1/+1 counters on this creature, draw a card (tur başına bir)".
CXL: typedies ("Whenever an Angel you control dies"), typeorent ("Whenever another Angel or Cleric you control enters"), cmdent/cmdatk ("Whenever your commander / a commander you control enters or attacks"). cxSpell: "You and target opponent each draw N".
Canlıda geçenler: Giada (1,2,3,5,6,7 sayaç), Bishop of Wings (iki tetik), Righteous Valkyrie (can + +2/+2), Lyra (anthem + lifelink), Always Watching, Angel of Vitality (+1 can, 25 can bonusu), Sephara (indestructible), Angelic Field Marshal (Lieutenant + vigilance), Exemplar of Light, Norn's Choirmaster, Tome of Legends (saldırı tetiği), Secret Rendezvous, Vanquisher's Banner.
Yapılmadı: Angelic Sleuth, Metropolis Reformer, Firemane Commando ikinci tetik, Herald of War indirimi, Angelic Destiny geri dönüşü, Tome of Legends giriş sayacı, Sephara alternatif bedeli, Serra Avenger zamanlama kısıtı, Herald of Eternal Dawn.

### 6. Tramplesaurus Rex (FDC) — 27 Aralık 2026

Genel: "Whenever another … enters, put a +1/+1 counter on it" sayacı giren karta koyar (önceden tetikleyen karta konuyordu: Surrak and Goreclaw) ve "It gains haste" uygulanır; `starVal` "equal to the number of <Tür>s you control" (Dungrove Elder 0/0 olup ölüyordu); `costReduce` "X is the total power of creatures you control" (Ghalta); evWatch hasar izleme → "Enrage / Whenever this creature is dealt damage" (yaratık hasardan ölürse tetik kaçar); cxEtb Clifftop Lookout; cxAct Loot; CXL enttough (Verdant Sun's Avatar), stunatk (Pugnacious Hammerskull).
Canlıda geçenler: Dungrove Elder, Surrak and Goreclaw, Verdant Sun's Avatar, Clifftop Lookout, Ghalta (bedel 0), Ripjaw Raptor (enrage), Regal Imperiosaur, Garruk's Uprising.
Denenmedi: Loot yeteneği, Pugnacious Hammerskull, Elder Gargaroth modları, Rishkar's Expertise.
Yapılmadı: Rishkar's Expertise bedelsiz oynatma, Rhonas saldırı şartı, Challenger Troll blok kısıtı, Kenrith's Transformation, Yeva flash, Tangleweave Armor X, Collective Resistance escalate.

### 7. Wretched Ranks (FDC) — 27 Aralık 2026

Genel: `anthem` küresel "<Renk|Tür> creatures get +N/+N" (Bad Moon, Lord of the Undead; bütün masalar), "other Zombies you control" küçük harfle yazılınca kart kendine de veriyordu (Death Baron); jetonlar rengini taşır (`col`, rules.js r44); "Create thirteen …" sayı kelimeleri; `starVal` "number of <Tür>s on the battlefield plus … cards in all graveyards" (Soulless One); yetenekte "X is the sacrificed creature's power" (Ghoulcaller Gisa).
CXL: selftydies ("Whenever ~ or another (nontoken) <Tür> (you control) dies"), nontyminus (Noxious Ghoul), atklose (Marchesa's Decree).
Canlıda geçenler: Bad Moon, Death Baron, Lord of the Undead, Cemetery Reaper, Undead Warchief, Soulless One (22/22), Diregraf Colossus (sayaç + büyü tetiği), Army of the Damned (13 jeton), Headless Rider, Undead Augur, Vengeful Dead, Noxious Ghoul, Marchesa's Decree (olay elle), Wight of Precinct Six.
Denenmedi: Gisa'nın X düzeltmesi (yetenek çalışıyor, X önceden soruluyordu).
Yapılmadı: Cryptbreaker ikinci yetenek (üç Zombie tap), Gravecrawler mezarlıktan oynama, Zul Ashur, Josu Vess kicker, Kalitas yer değiştirme, God-Eternal Bontu kütüphaneye dönüş, flashback, Consumed by Greed gift, Razorlash Transmogrant.

### 8. Keen Engineering (FDC) — 27 Aralık 2026

Genel: `anthem` "Other artifact creatures you control get" ve "Colorless creatures you control get" (önceki hâlde artifact olmayanlara da veriyordu / hiç vermiyordu); `starVal` artifact sayımına jetonlar dahil; `abilsOf` + `activate` "Tap N untapped <Tür>s you control: …" bedeli (`tapN`; Shimmer Dragon, Whirler Rogue, Cryptbreaker); cxSpell All Is Dust.
Canlıda geçenler: Sai (Thopter), Master of Etherium (9/9), Chief of the Foundry, Forsaken Monument (+2/+2 ve can), Psychosis Crawler (*/* ve çekince can kaybı), Broodstar, Shimmer Dragon (iki artifact tap → kart), All Is Dust.
Yapılmadı: Myr Battlesphere, Steel Hellkite, Mazemind Tome sürgünü, Graaz, Darksteel Juggernaut saldırı zorunluluğu, Duplicant, Misleading Signpost, Forsaken Monument ek {C}, Shimmer Dragon şartlı hexproof, Fall from Favor.

### 9. Blight Curse (ECC) — 27 Aralık 2026

Yeni altyapı: `mctSeen/mctWatch` — bütün masalarda −1/−1 sayaç artışını izler (evWatch + ölüm anında `killCard`/`move` içinden eşzamanlı), `hadM` (son 5 sn içinde −1/−1 sayaçlı öldü), `mctPick`. `enterCounters` "enters with N -1/-1 counters". `abilsOf` "Put a -1/-1 counter on this creature: …" / "Remove a -1/-1 counter from this creature: …" bedelleri (`mcost`).
CXL: mctself (Dusk Urchins), mctnonblack (Midnight Banshee), mctdies (The Scorpion God, Dread Tiller), mctoppdies (Necroskitter, The Reaper). cxAct: "Put a -1/-1 counter on another target creature", "Untap this creature". cxEtb: The Reaper girişi.
Canlıda geçenler: Auntie Ool (kendi yaratığında kart, rakipte can kaybı), Hapatra, Wickersmith's Tools, Carnifex Demon (iki sayaçla giriş), The Scorpion God (yetenek + ölüm tetiği), Necroskitter (rakip yaratığı alma), Devoted Druid, Grim Poppet, Midnight Banshee.
Denenmedi: Dusk Urchins saldırı sayacı, The Reaper girişi ve geri alma, Dread Tiller, Flourishing Defenses.
Yapılmadı: Ward—Blight, Eventide's Shadow, Aberrant Return, Puca's Covenant, Ferrafor, Tree of Perdition, Vraska −2/−9, Puppeteer Clique, Archfiend of Ifnir, Glissa modları, Everlasting Torment, Kulrath Knight, Burning Curiosity blight bedeli, Scorpion God ele dönüş.

### 10. Dance of the Elements (ECC), 11. Multiverse Reforged (FRC), 12. Avengers Assemble (MSC) — 27 Aralık 2026

Yeni altyapı: `copyTok(n,o)` + `cp:1` — bir kartın jeton kopyası artık kendi metniyle çalışır (giriş, tetik, statik, yetenek; `scan`, `fire2`, `statLines`, `anthem`, `abilsOf`, `onEnter` cp'yi gerçek kart sayar). `etbX` giriş tetiği katlama (Yarok, Panharmonicon). `lineModes` + girişte ve saldırıda "choose one / two / one or more —" seçimi (önceden girişte hiç sorulmuyordu). `putBf`, `revUntil`, `rndBottom`, `pumpU`, `kwList`, `G.retE` (tur sonunda dönen kartlar), `G.olN` (rakibin bu tur kaybettiği can). `sacEnd` gerçek kartta da çalışır. Sadakat yetenekleri `cxAct`'ten geçer. `enterCounters`: "enters with N <ad> counter".
rules.js r46: `tgkw` ("target X gains <yetenek> until end of turn"; önceden hiç işlenmiyordu), `handty`, "on him/her", "Target player gains N life", "nonartifact, nonblack creature" virgüllü süzgeç. `targetsFor`: "nonblack" ve "black creature" renk süzgeci (önceden yok sayılıyordu). KO: "Shang-Chi and the …" kısa ad. "Heroes" çoğulu.
Canlıda geçenler — 10: Mulldrifter jeton kopyası, Ashling (kurban → kopya), Yarok ×2, Cavalier of Thorns, Omnath Locus of the Roil, Omnath Locus of Rage, Eclipsed Flamekin, Titan of Industry, Risen Reef, Mass of Mysteries (myriad verdi), Endurance, Incandescent Soulstoke, Horde of Notions, Haunting Voyage. 11: Jace +1/−3, Venser (seçim penceresi), Jhoira, Niv-Mizzet, Fact or Fiction, Avacyn, Proteus Staff, The Ur-Sphinx, Archfiend of Despair. 12: Captain America Team Leader, Captain America Living Legend, The Wasp, Bastion Protector, She-Hulk (trample), Hero's Blade, Hercules, Shang-Chi (10. sayaç), Winter Soldier, Iron Man, Photon, Tome of Legends.
Denenmedi: Slithermuse, Cream of the Crop, Cavalier ölüm etkisi, Faeburrow Elder, Omnath Locus of the Void, Firebird, Folk Hero, Ur-Sphinx indirimi, Quinjet seçimi (r45 sonrası).
Yapılmadı — 10: Impulsivity, Muldrotha, Descendants' Fury, Realmwalker, Springleaf Parade manası. 11: Teferi's Reproach, Tamiyo, Serra's Emissary, Darksteel Angel, Shark Typhoon cycling, Plan for All Outcomes (empower), Windcrag Siege Mardu, Venser kopya modu, Jace'in saldırı vergisi. 12: She-Hulk blok sayacı, Captain Marvel, Scarlet Witch, Quicksilver, Jocasta, Vision, Thor +1 hasar, Gift of Immortality, Captain Mar-Vell flash.

- Tarmogoyf jetonu: destede Tarmogoyf kartı yoksa türü (Lhurgoyf) bilinmiyor, Pyrogoyf tetiklenmiyordu (hazır Graveyard Overdrive destesi). `TKTY` ile düzeltildi.

- Canlı test aracı: `test/harness.js` (H.load / H.start / T.cast / T.act / T.atk / T.report / H.clean).

### 13. Doom Prevails, 14. The Fantastic Four, 15. Wakanda Forever (MSC) — 27 Aralık 2026

Altyapı: `conniveEv` ("Whenever a creature you control connives"), `lineX`/`LINEX` ("For each opponent, tap/destroy/N hasar/… up to one target creature", saga + giriş + büyü + yetenek), `payatk` ("Whenever you attack / ~ attacks, you may pay {…}. When you do, …"), `ncst` + `G.ncT` ("if you've cast a noncreature spell this turn"), `freeFrom`/`freeNow`/`stealTop` (bedelsiz / çalınan kartlar), Mayhem (mezarlık menüsü, `dsT`), Vibranium ve Powerstone jetonu mana verir ({C}; "yalnız artifact büyüsüne" kısıtı uygulanmıyor), `chm` ("that hasn't been chosen"), Annie Joins Up tetik katlama, Divine Visitation, "legend rule doesn't apply". rules.js r47.
Canlıda geçenler — 13: Doctor Doom, Glorious Purpose (6. sayaç dahil), Iron Monger, Ultron Unlimited, The Squadron Sinister, Tri-Sentinel, Kang Dynasty I, Age of Ultron I-II-III, Kang Temporal Tyrant, Klaw, The Frightful Four (olay elle), Extract Power, Black Market Connections. 14: Invisible Woman, The Thing, Human Torch, Council of Reeds, Dragon Man, Namor, Expressive Iteration, Recurring Insight + Rebound sürgünü, Mind's Dilation (olay elle), Cosmic Crucible manası, Promise of Loyalty, Tragic Arrogance, Ultimate Nullification. 15: T'Challa, Vibranium manası, Nakia, Wakanda Forever!, Kimoyo Beads, Bast, Storm (saldırı), M'Baku, Divine Visitation, Dispatch, N'Yami-Class Mother Ship, Vibranium Mining Mech.
Denenmedi: Mayhem ile oynama, Killmonger, Superior Foes, Kang Dynasty III, The Fantasticar, Annie Joins Up, Storm savunma tetiği, Metalwork Colossus indirimi.
Basitleştirme: Promise of Loyalty sonrası botun vow'lu yaratığı kimseye saldırmaz; Tragic Arrogance'ta botlarda en ucuz kalıcılar kalır (oyuncu seçmez).
Yapılmadı — 13: Molecule Man, Batroc multikicker, Kang Prime, Lady Loki, Puppet Master, Archnemesis, Typhoid Mary. 14: Mister Fantastic kopyalama, Galactus, Silver Surfer, Alicia Masters, Black Bolt, Cosmic Crucible kopyası, Collective Effort escalate, Negative Zone Portal, Mirage Mirror. 15: Queen Mother Ramonda, Hatut Zeraze, Ancestral Communion, Heart-Shaped Herb, Panther Habit, Conduit of Worlds tap yeteneği, Metalwork Colossus mezarlıktan dönüş, Fleecemane Lion.

### 16. Turtle Power! (TMC), 17. Federation Fleet, 18. Klingon Fury (TRC) — 27 Aralık 2026

Altyapı:
- **Station / Spacecraft**: `stN` (yaratık eşiği), `stCh` (şarj), `isCre` eşiğe ulaşınca yaratık sayar, `KOL`/`staticKw` "N+ | …" satırlarını eşiğe göre açar, `abilsOf` Station yeteneği (başka yaratığı tap'le, gücü kadar şarj).
- **LX kalıp motoru**: `LX` tablosu [regex, uygulama]; büyü (`cxSpell`), giriş (`cxEtb`), yetenek (`cxAct`), saga ve saldırı/2. kart/ölüm tetikleri (`lxatk`, `lxdraw2`, `lxdies`) aynı tabloyu kullanır. Yeni kart etkisi için önce buraya kalıp eklenir. Hatırlatma metni ve "Ad — " öneki temizlenir.
- `atkOpps()`/`G.atkAll` (bu tur saldırılan rakipler; Battlefront), "Whenever you attack" çoklu hedefte tek sefer (`ctx.grp`), `lvbFire` ("another nontoken creature you control leaves the battlefield"), `m2` olayı (ikinci ana evre), Raid şartı, Mutagen jetonu, Alhammarret can katlama, "X spells and Y spells you cast cost less".
- `targetsFor` artık "tapped / untapped", "with(out) flying", "with power/toughness/mana value N or less/greater" şartlarını uygular (rules.js r49 bu şartı hedefe ekler). Önceden "destroy all tapped creatures" bütün yaratıkları yok ediyordu.
- KO: "Ensign Kim", "Chief O'Brien" gibi unvan+soyad kısa adları.
Canlıda geçenler — 16: Heroes in a Half Shell, Donatello, Splinter, April O'Neil, Raphael (×2 hasar), Casey Jones, Michelangelo, Ninja Pizza, Lita, Tokka & Rahzar, Continue?, Arcade Cabinet, Special Move, Together Forever (support), Big Mother Mouser, Wave Goodbye, Mutagen jetonu. 17: Jean-Luc Picard, Ensign Harry Kim, Spot, Worf Son of Mogh, U.S.S. Enterprise-E (giriş + Station + saldırı), Enterprise-C, Stargazer (Unification ile), Commander Riker, Unification I-II, Temporal Tribulation (sürgün), Julian Bashir, Fevered Visions (olay elle), Alhammarret's Archive (can). 18: Worf Defiant Commander, Indelicate Healer, Gagh Slinger, Korok, Martok, K't'inga (giriş), Gnarling Targ, Curzon Dax, Duelist's Heritage, Beacon of Kahless, The Promise of Kahless, Sins of the Father I-II-III.
Denenmedi: Rat King, Shredder, Level Up, Baxter saldırısı, Krang, Chief O'Brien, Vic Fontaine, Galvanizing Tenor, Temporal Tribulation dönüşü, maliyet indirimleri (Own the Day, Fast Forward, Gagh Slinger), Disrupt Decorum (hatırlatma metni düzeltmesinden sonra).
Bilinen sınır: çoklu hedef saldırıda gruplar sırayla çözülür; takıma güç veren tetikli grup öne alınır. Aynı anda birden çok yaratık ayrılınca Splinter yalnız kendisi masadayken ayrılanları sayar.
Yapılmadı — 16: Krang'ın katlaması, Electric Seaweed, Super Combo (replicate), Double Jump fuse, Coin of Mastery, Vigor, Partner with araması. 17: Ezri Dax, Tuvok, Prometheus 8+, Alhammarret kart katlama, Chronomantic Escape, Geordi bloklanamaz. 18: Kang goad, Koloth, Voq, K'Vort hexproof.

### 19. Landing Party, 20. We Are the Borg (TRC), 21. Lorehold Spirit (SOC) — 27 Aralık 2026

Altyapı (kurallar r50): tetik gövdeleri ve modlu etkiler LX tablosundan geçer (`trigBody`, `runBody`, `LXC` tetik bilgisi); genel mezarlıktan dönüş kalıbı ("return target … card with mana value N/X or less"); `dnLands` (farklı adlı arazi sayısı); `assim` + `c.asm` (assimilate: +1 sayaç, Borg artifact yaratık); `finality` sayacı (ölünce sürgün), `c.bpt`/`c.xty` (taban güç / ek tür); artifact yaratık jetonu (`tok.art`); renkli anthem ("Other red creatures"); `othUntap` (rakip untap adımında çözülme); `c.dT` (botta ölüm turu).
İptal iadesi (`cxBegin/cxPick/cxEnd`): ilk hedef seçimi iptal edilirse sadakat, mana, tap ve kart geri gelir. Grist −2, Jefferies Tube (yetenek) ve Dispatch (büyü) ile canlıda denendi.
Canlıda geçenler — 19: Commander Spock (giriş + saldırı), Lt. Arex, Christine Chapel, Janice Rand, Sulu, McCoy, Uhura, Fleet Captain Pike (iki yetenek), Jefferies Tube, Guardian of Forever (kurban), Balance of Terror I-II, Shuttlecraft Galileo. 20: The Borg Queen (giriş), Gift of Perfection, Best of Both Worlds I-II-III, Battle of Wolf 359, Assimilate the Wounded, Conquest Mission, Emergency Regeneration, Borg Scout Sphere uçma, Astral Cornucopia manası, Unwinding Clock (olay elle). 21: Quintorius −4 ve jeton tetiği, Angel of Indemnity, Excava, Sun Titan (giriş), Teshar, Venerable Warsinger, Augusta, Ao (+1 sayaç modu), Wave of Reckoning, Balefire Liege, Guardian Scalelord, Primary Research, Sevinne's Reclamation, Hofri, Quintorius +1.
Denenmedi: 19: Kyle. 20: X ile Cornucopia oynama, Queen's Diamond, Drumbellower, Immortal Sun. 21: Lorehold Charm'ın kart döndürmesi, Ao'nun 7 kart modu.
Yapılmadı — 19: Colossal Clone Master, Chekov, Botany Bay hasar tetiği, Planet Killer, Augur of Autumn, Starfleet Communicator. 20: Võx, Assimilation Assessor, Hugh (replicate), Optimization Annex, Collective Override (ikisini birden seçme), Forsaken Monument manası, Everflowing Chalice multikicker. 21: Guardian of Faith, Laelia, Conspiracy Theorist, Serra Paragon, Vanguard, Squee'nin mezarlıktan oynanması.

### 22. Prismari Artistry, 23. Quandrix Unlimited, 24. Silverquill Influence, 25. Witherbloom Pestilence (SOC), 26. Goblin Storm, 27. Hatsune Miku, 28. Odds and Ends (SLD), 3. The Hosts of Mordor (LTC) — 27 Aralık 2026

Altyapı (kurallar r54):
- **Prepared kartlar** (`lay:'prepare'`): `card()` ön yüzü esas alır, `setPrep`/`castPrep`; hazırlanan yaratığın menüsünde "📜 büyü" yeteneği çıkar, büyünün kopyası oynanır.
- **Büyü kopyaları** `spCopies`: Storm, Gravestorm (`G.pgy`), Demonstrate (rakip kopyası `oppDemo`), ilk X büyüsünü kopyalayanlar (`c._cpy`), Plumb the Forbidden, Zada / Mirrorwing (`SPT` hedef kaydı, `AUTOT` otomatik hedef). Magecraft "cast or copy" kopyada da tetiklenir (`magec`).
- **X**: `sX(u)`, `XV0`; Zimone indirimi, Unbound Flourishing X×2; yetenekteki X `cxAct`e geçer.
- **Strive, Spree, Buyback, Harmonize, Boast**, "sacrifice X creatures" ek bedeli, X'li Cycling ve "When you cycle this card" tetiği, mezarlıktan masaya dönen yetenek ("Return this card from your graveyard to the battlefield"), Past in Flames.
- Tetik katlama: Veyran, Harmonic Prodigy, Roaming Throne. Tur sonuna kadar kopya `copyEot` (`eotN`). Kendi üzerine sayan güç `selfScale` ("gets +1/+0 for each …"). "Attacking Pests …", "as long as it has N +1/+1 counters", "N quest counters", City's blessing şartları.
- Jetona verilen tırnaklı yetenek `e.ab` / `tok.ab`: önceden jeton yaratılırken hemen çalışıyordu (Pest: ölünce +1 can). Artık jetonun kendi tetiği.
- Genel düzeltmeler: "Creatures you control get +N/+N until end of turn" jetonlara işlemiyordu; "copy of it / this creature" yanlış yaratığı soruyordu; "target player loses N life" sana yazıyordu (Blood Artist); ölüp dönen kartta eski hasar kalıyordu (Enduring kartlarında sonsuz döngü); Ward ödenmeyince bedel geri veriliyordu; "instant/sorcery card in your graveyard" indirimi bütün mezarlığı sayıyordu; "destroyed this way" sayısı elle soruluyordu.
Canlıda geçenler — 22: Inspired Skypainter, Dirgur Focusmage (hazırlanma), Renegade Bull, Replication / Creative Technique, Twinflame (2 hedef), Storm-Kiln Artist, Veyran, Muddle, Abstract Performance, Rootha, Volcanic Salvo, Aether Gale, Plargg, Cursed Mirror. 23: Zimone (sayaç), Lattice Library, Kinetic Ooze, Hydroid Krasis, Stroke of Genius, Animist's Awakening, Open the Way, Benevolent Hydra, Biomass Mutation, Nexus Mentality, Striding Shotcaller, Zimone's Hypothesis, Zimone All-Questioning, The Goose Mother. 24: Killian (iki yetenek), Kor Spiritdancer, Angelic Destiny, Hateful Eidolon, Eidolon of Countless Battles, Armored Skyhunter, Herald of Amity, Shadrix, Nils, Keen Duelist, Ghoulish Impetus, Changing Loyalty, Eiganjo Dynastorian (hazırlanma), Darksteel Mutation, Breena (sen ve bot saldırınca). 25: Eccentric Pestfinder, Feral Appetite, Blight Mound, Tendershoot, Gorma, Immoral Bargain, Ominous Harvest, Bloodghast, Nether Traitor, iki Dina, Plumb the Forbidden, Teacher's Pest, Wight. 26: Zada (Crimson Wisps, Wild Ride), Pashalik Mons, Rundvelt, General Kreat, Broadside Bombardiers, Grenzo, Empty the Warrens, Great Train Heist (2. seçenek), Past in Flames menüsü, Goblin Dark-Dwellers, Haze of Rage (buyback + storm). 27: Trostani, Voice of the Blessed, Angelic Chorus, Nykthos Paragon, Bramble Sovereign, Soul of Eternity, Lathiel, Phyrexian Processor, Invincible Hymn, Silverquill Lecturer, Ghalta and Mavren, Excavation / Healing Technique, Cleric Class 3. 28: Yennett, Dazzling Sphinx, Thief of Sanity, Master of Predicaments, Chaos Wand, Toxrill, Planeswalker's Mischief, Enigma Sphinx, Extinction Event, Leadership Vacuum, Inniaz, Marvo, Time Stop. 3: Sauron (iki yetenek), Shelob (sürgün ve sürgünden masaya), Gríma, In the Darkness Bind Them I-IV, Orcish Siegemaster, Corsairs, Lidless Gaze, Monstrosity of the Lake, Knollspine Dragon, Balrog cycling, Wake the Dragon (jeton tetiği), Subjugate the Hobbits, Summons of Saruman, Decree of Pain. 26 ve 27'ye ek: Goblin Lackey, Gruff Triplets, Song of Freyalise manası, Resplendent Angel.
Denenmedi: 22: Thunderclap Drake, Mirrorwing Dragon, Leitmotif'in kendi kopyası (düzeltme sonrası). 23: Owlin Spiralmancer kopyası, Unbound Flourishing, Tanazir, Fractal Harness, Forgotten Ancient, Perplexing Test. 24: Songbirds' Blessing, Gift of Immortality, Screams from Within, Shielded by Faith, Combat Calligrapher. 26: Harmonize, Spree 1. ve 3. seçenek. 27: Dazzling Theater convoke. 28: Skyclave Apparition, Void Winnower'ın bota etkisi, Vesuvan Drifter kopyası, Mirage Mirror. 3: Rampaging War Mammoth cycling.
Yapılmadı — 22: Galazeth manası, Brazen Borrower blok kısıtı. 23: Kami of Whispered Hopes X manası. 24: Eriette (saldıramaz), Flickering Ward koruması, Fallen Ideal'in kurban yeteneği, Replicate, Bestow, Firemane'in rakip çekişi, Nils'in saldırı vergisi. 25: Woe Strider sayaçla escape. 26: Conspicuous Snoop, Howlsquad max speed, Mogg War Marshal echo, Gift (Sazacap's Brew). 27: Vorinclex'in rakip arazi kilidi, Dazzling Theater'ın ikinci kapısı. 28: Aboleth Spawn, Aeon Engine, Aminatou −6, Exchange of Words, Fatespinner, Imprisoned in the Moon, Misleading Signpost, Psychic Battle, Shared Fate, Soothsaying, Space Beleren, Swift Reconfiguration, Void Winnower blok kısıtı, Aerial Extortionist çekişi. 3: Notion Thief, Treasure Nabber, Troll of Khazad-dûm blok kısıtı, Lord of the Nazgûl koruması.
Bilinen sınır: aynı anda ölen birden çok yaratıkta, tetikleyen kart da ölüyorsa (Shelob + toplu temizlik) sonraki ölümleri görmez. Çalıp oynadığın rakip kartı bitince senin mezarlığına gider.


Duman testi: botlarla 3 tam tur oynandı, konsol hatası yok (27 Aralık 2026).

### 22–28 ve 3: eksik kapatma turu — 27 Aralık 2026 (kurallar r55)

Yukarıdaki "Denenmedi" ve "Yapılmadı" satırlarının güncel hali budur.
Altyapı: **Room** kapıları (`c.dr`, `roomOpen`, menüde 🚪), **Bestow** (`c.best`), **Replicate** (`c.rpl`), **Gift**, **Start your engines / Max speed** (`G.spd`), kütüphanenin üstünden oynama (`topCast`, kütüphane menüsü), takılı karttan **korunma** (`protOf` artık Aura/Equipment'a bakar), `noC` (yaratık olmaktan çıkaran Auralar), "sana saldıramaz" süzgeci (`noMe` — vow'lu yaratık artık başka rakiplere saldırabilir), sayaçlı saldırı vergisi (Nils), çekiş değiştirenler (`drawSub`: Notion Thief, Shared Fate), `patk` (bot başka rakibe saldırınca), "3+ yaratıkla bloklanır" (`need3`), `{X}:` bedelli yetenekler.
Canlıda geçti — 22: Galazeth manası, Thunderclap Drake, Mirrorwing Dragon, Leitmotif'in kendi kopyası. 23: Owlin kopyası, Unbound Flourishing, Fractal Harness, Forgotten Ancient, Tanazir, Kami manası, Perplexing Test. 24: Eriette, Nils, Flickering Ward (korunma ve ele dönme), Gift of Immortality, Songbirds' Blessing, Bestow, Replicate. 25: Woe Strider (sayaçla escape). 26: Conspicuous Snoop (üstten oynama izni), Howlsquad hızı ve manası, Sazacap's Brew (Gift), Harmonize, Great Train Heist (Untap ve Treasure seçenekleri çalışmadan önce düzeltildi). 27: Dazzling Theater / Prop Room, Vorinclex arazi kilidi. 28: Void Winnower blok kısıtı, Imprisoned in the Moon, Skyclave Apparition, Vesuvan Drifter, Mirage Mirror, Soothsaying, Space Beleren −1, Aminatou −6, Shared Fate, Aeon Engine, Fatespinner, Aboleth Spawn, Aerial Extortionist. 3: Notion Thief, Treasure Nabber, Rampaging War Mammoth cycling (hedef ve bedel).
Yazıldı, denenmedi: Brazen Borrower ve Troll of Khazad-dûm blok kısıtı, Combat Calligrapher ve Firemane (bot saldırısında), Fallen Ideal kurban yeteneği, Swift Reconfiguration, Space Beleren +1/−5, Great Train Heist Treasure'ı (düzeltme sonrası), Snoop'un üstteki Goblin'in yeteneğini alması, Void Winnower'ın bota büyü yasağı, Shielded by Faith tetiği.
Yapılmadı: Exchange of Words, Psychic Battle, Misleading Signpost. Lord of the Nazgûl'ün Ring-bearer korunması (botlarda Ring-bearer yok, etkisiz).
Basitleştirme: Fatespinner'da bot savaş ya da kart çekmeyi atlar (ana evreyi seçmez); Shared Fate'te bot aldığı kartı eline koyar.

## Maha destesi (27 Aralık gece)
- Kurallar: `baseTou` ("Creatures your opponents control have base toughness N"), genel eksi statikler (All / Other / Creature tokens / Nonblack / chosen type / enchanted player), `Enchant player` (`c.encP`), `botDying` (render sonrası bot SBA), undying + "return it to the battlefield tapped", Extort, Entwine, Multikicker, "costs {N} less if it targets a legendary", Kalitas sürgünü, Caged Sun manası, elden "Discard this card:" yetenekleri (CHRE), −1/−1 sayacı bedeli.
- `pickType(title,{foe|gy|def})` ve `pickCardName(title)`: tür/kart adı artık yazılmaz, listeden seçilir; geçersiz ad kabul edilmez. Yeni tür soran kartlar da bunu kullanmalı.
- Masaya giren kart yeni nesnedir: `mct/tmp/dmg/wy/_em/_en/_ms/doom` `move`'da silinir (eskiden −1/−1 sayaçları komutanla birlikte geri geliyordu).
- `ptNote`/`ptWhy`: dayanıklılığı hangi kartın ne kadar değiştirdiği; ölüm penceresinde ve üstüne gelince önizlemede.
- `gBack(before)`: iptal geri sarması; bot turu sürerken nesne kimliklerini korur (yoksa `endTurn` G!==G0 görüp BUSY'yi açık bırakıyor, masa kilitleniyordu). `G=JSON.parse(before)` yazma. `BTK` jetonu: geri al / yeni oyun bot turunda gelirse BUSY kapanır. `abPayable`: cevap penceresi yalnız bedeli ödenebilen yetenekleri gösterir.
- `botAsk`: bot, oyuncunun kalıcısını hedefleyen ya da masayı temizleyen bir büyü/yetenek/tetik/planeswalker kullanınca çözülmeden önce cevap penceresi (elden instant/flash, hedefliyse masadaki yetenekler). Hedef `b._force`, boşa giderse `b._fiz`; `botDone` temizler. `botRespond` artık async.
- Botlar hedef kurallarına uyar: `botCanTgt` (Hexproof, Shroud, Protection, phase), `targetsFor` ile "mana value/power/nonblack…" şartı, `botWard`/`botWardPlan` (Ward: mana, can, kart atma, kurban). Ödeyemezse o kartı hedeflemez; `wardOf` verilen Ward'ı da görür (Other … you control have ward, Equipped creature has ward). Oyuncu tarafında Ward—Discard / Ward—Sacrifice sorulur.
- `doomMark`: durum tabanlı ölümler aynı anda (704.3); Maha ölürken 1 dayanıklılıkla ölecek rakipler de ölür. Toplu hasar önce rakip masalara işlenir.
- `Pay {E}` bedeli `G.pc.en` sayacından düşer; "Sacrifice another X or Y" bedeli; "You lose life equal to that permanent's mana value"; Diabolic Servitude çıkışı.
- Rakip yaratıkların o anki güç/dayanıklılığı küçük kartta (`opT`); büyütmede "(basılı X/Y)".
- `assets/kart-tr.js`: elle yazılmış Türkçe metin + notlar (68 kart). `EDHTr.get` önce buna bakar; masada büyütmede ve deste sayfasında "Detay" olarak çıkar.

## Masa efektleri, diyar sesi, müzik (28 Aralık)
- `assets/fx2.js` (`EDHFX` üstüne): `strike` (saldırı izleri, `fxStrike` resolveCombat başında), `beam`/`mineOut`/`oppOut` (ölüm + kaynağından ışın, `fxSrc` KC'den), `wave` (700 ms'de 4+ ölüm), `spell` (büyü çemberi; castCore 780 ms bekler), `circle`, `table` (deste rengine göre zerreler, can ≤10 kırmızı kenar). Hepsi ✨ ayarına ve prefers-reduced-motion'a uyar.
- `sound.js`: `mana(renkler)`, `strike`, `wipe`; diyar sesi `amb` = auto/W/U/B/R/G/off, `av` düzeyi; `SND.deck(ci)`.
- `music.js`: 7 albüm; `vids:[]` çok parçalı albüm. Yalnız resmî kanal ya da resmî MTG şarkısı olarak yayımlananlar. ⏮⏭ parça atlar.

## Resimli rehber
`/rehber/maha/`: kart resimli taktik sayfası (resimler Scryfall collection API, `kart-tr.js` notları). Maha destesinin sayfasında düğmesi var. Yeni deste rehberi aynı kalıpla `/rehber/<ad>/`.

## Tek tıkla deste ekleme linki (27 Aralık 2026)
`/app/#/yeni/<liste>` → `/listeler/<liste>.txt` dosyasını okuyup önizlemeye getirir; kaydetmek kullanıcının tıklamasıyla olur, giriş yoksa girişten sonra aynı sayfaya döner. İlk satır `# Ad` deste adıdır. İlk liste: `maha` (Maha, Its Feathers Night, 100 kart).
- Yalıtılmış test alanı: `disa-panel.vercel.app/test/iso.html` bir kez açılınca o tarayıcıda eski adres yönlendirmez; testler kullanıcının edhpod oturumu ve desteleriyle aynı depoyu paylaşmaz.
- 27 Aralık: `parseList` tek satıra yapışan listeyi, "32Swamp", "Swamp x32", "Swamp 32", "Swamp (32)" ve ``` işaretli metni de okur.

## Masa şekli ve "Ne oldu, neden?" (28 Ara 2026)
- `assets/masa-mat.css` (masa-theme.css'ten SONRA yüklenir): ceviz masa, tek parça keçe örtü (`.board`), örtü rengi `body[data-mat]` = destenin renk kimliği; ses/ayar penceresinde "Masa örtüsü" (UI.mat) ile elle seçilir.
- `#feed`: ≥1700px sağda kendi sütunu (`body.feedcol`, `--fw`), müzik kutusu bu sütunun altına oturur; daha dar ekranda sağ altta düğme, basınca çekmece. `UI.feedMin` geniş, `UI.feedOpen` dar ekran durumudur. Sebep metni 3 satır, dokununca tamamı açılır.
- Rakip kutusu ızgara: solda büyük kalıcılar, sağda araziler; üst şerit komutanın renk kimliği (`ciGrad`).
- Dikkat: `.fl` genel bir sınıf (flex); panelde `display:block` ile ezildi.

## 4–5–6 eksik kapatma turu — 28 Aralık 2026
Yukarıdaki 4., 5. ve 6. deste bölümlerindeki "Denenmedi / Yapılmadı" satırlarının güncel hali budur.
Genel altyapı (bütün desteler):
- **Savaş hasarı işlenir**: `combatCalc` artık `dmg` döndürür, `markDmg` sağ kalanlara `c.dmg` yazar (önceden savaş hasarı hiç işaretlenmiyordu; Enrage savaşta tetiklenmiyor, aynı turdaki hasarlar toplanmıyordu). `dmgDie`: hasardan ölen yaratığın "is dealt damage" tetiği. `botEot`: her bot turunun sonunda bütün masalarda tmp/tkw/dmg silinir.
- **"loses all abilities"**: `noAb(c)` / `nabN(ad)`; KOL, kw, abilsOf, srcsOf, wardOf, botTrig, tyHas/hasType buna bakar (önceden okunuyor ama uygulanmıyordu).
- **Blok tetikleri**: `blkTrig` ("Whenever ~ attacks or blocks / blocks"), `blockDlg` → `blockDlg0` sarmalayıcısı.
- `DEFP`: "defending player controls" hedefleri yalnız saldırılan oyuncudan. `poolEnd()`: "You don't lose unspent red mana". `lvbFire`: "Whenever a creature you control leaves the battlefield" (jetonlar dahil). `tgtTrig`: bot kalıcını hedefleyince tetik. `meHex`/`foesT`: "You have hexproof". `noLose`: "You can't lose the game". `celOf`/`celN`: Celebration. `topCast` "with power N or greater" + haste (`topH`). `gypay`: Dragon girince mezarlıktan ele. `subCast`: büyü çözülürken başka büyü. `oneBlk`, `cantAB`, Escalate (mana), renge/türe göre flash, `hurtP`.
Canlıda geçti — 4: Outpost Siege Dragons, Atsushi (Treasure), Herald's Horn "aldı", Tyrant's Familiar hedefi, Parapet Thrasher, Thunderbreak Regent, Leyline Tyrant (iki yetenek), Spit Flame, Breaching Dragonstorm, Thundermane Dragon, Goddric. 5: Angelic Sleuth, Metropolis Reformer, Firemane Commando, Herald of War, Angelic Destiny, Tome of Legends, Sephara alternatif bedel, Serra Avenger, Herald of Eternal Dawn, Archangel of Tithes (saldırı ve blok vergisi), Seraph of the Sword, Metallic Mimic türü, Merchant of Truth. 6: Rishkar's Expertise, Rhonas, Challenger Troll, Kenrith's Transformation, Yeva, Tangleweave Armor, Collective Resistance (Escalate), Loot, Hammerskull, Elder Gargaroth (blok), Ripjaw Raptor (savaşta), Goreclaw, Paradise Druid, Rishkar manası.
Denenmedi: Reformer'ın hasardan ölürken can kazandırması (düzeltme sonrası, aynı yol Ripjaw'da geçti), senin blok pencerende tek blok sınırı uyarısı, Escalate'in mana dışı bedelleri (yapılmadı).
Sıradaki: 7. Wretched Ranks.

## Rakip alanı (29 Ara 2026)
- `fitOpps`/`fanFit`: rakibin bütün kalıcıları kaydırmasız sığar; satır sayısını ve bindirme payını kendisi seçer. Kalabalıkta `#opps.tall` (28,5vh), boşken 21vh. Tap'li rakip kartı 90° yerine eğik + karartılmış (yer kazancı). 3+ aynı jeton `grpTok` ile tek kartta ×N.
- `oppBig(id)` / `[data-obig]`: ⤢ düğmesi rakibin masasını pencerede büyük gösterir.
- Ahşap: `UI.wood` → `body[data-wood]` (mese varsayılan, ceviz, maun, abanoz, gri).

## Uygulama iskeleti (29 Ara 2026)
- `assets/shell.js` + `shell.css`: <900px alt menü (`#tabbar`: Desteler, Koleksiyon, Tara, Kartlar, Menü), geniş ekranda "Kartlar" ve "Araçlar". Masa oyun ekranı, `/tara/` (AGPL) ve `/can/` dışında her yerde.
- `assets/lib.js` (`X.*`): ortak kart/fiyat/deste/koleksiyon işlevleri. `assets/page.js`: yeni sayfaların üst çubuğu. Sayfalardaki menü etiket kodu yalnız `#nav a[data-r|data-k]` bağlantılarına dokunur.
- `/kartlar/`: Scryfall araması (süzgeç, sonsuz kaydırma, durum adres satırında), Setler (tamamlama), İstek listesi (`#istek`, hedef TL). `/takas/`: iki taraflı hesap, koleksiyona işleme, geçmiş. `/can/`: 2–6 kişilik sayaç, hesap istemez.
- `user_lists` (sql/10): istek listesi ve takas geçmişi; tablo yoksa liste cihazda kalır.
- `sw.js`: önce ağ, yoksa önbellek. Asset sürümü değişince ön yükleme listesindeki `?v=` de değişmeli. Uygulama içi tarayıcı panelinde service worker kaydolmuyor; internetsiz test yerel Chromium ile yapıldı.
- Telefon uygulaması: önce ana ekrana ekleme (PWA), sonra aynı site Capacitor ile paketlenir. Denenmedi: gerçek telefon, girişli eşitleme.

### Düzen EDHPod'a özgü (29 Ara 2026, ikinci tur)
Kullanıcı isteği: örneklere bak ama kopyalama, kendi yapımız olsun. ManaBox alt menüsü Home/Search/Collection/Decks/Scan; ilk sürümümüz buna çok yakındı, değiştirildi.
- Menü: **Desteler · Kartlar · (Oyna) · Takas · Ekip**. Ortadaki düğme kendi logomuz; "Nasıl oynayalım?" penceresi: Arkadaşlarla / Tek başına / Gerçek masada.
- Kartla ilgili her şey `#cstrip` şeridinde: Kart bul, Bendekiler, Alacaklarım, Setler, Kamerayla ekle. Adresler: `/kartlar/#ara|#istek|#setler`.
- Kural: başka uygulamanın adı yalnız içe/dışa aktarmada; ekran görüntüsü, simge, metin, kod alınmaz.
- Wizards Fan Content Policy resmi metni bütün altbilgilerde. Site ücretsiz kalmalı; ödeme duvarı politikaya ve Scryfall kurallarına aykırı. Politika, Wizards içeriğinin başka oyunlarda kullanılmasını da yasaklıyor: online masa gri alan, mağaza uygulamasından önce hukuki görüş/izin gerekir.

## Global sürüm: dil, para, gelir (29 Ara 2026)
- Karar: ürün ücretsiz; gelir yalnız bağış ve reklam. Ödeme duvarı yok.
- `assets/i18n.js` (her sayfada ilk betik): dil tarayıcıdan (tr/de, diğerleri en), para birimi TRY/EUR/USD. `EDHI.t(tr,en,lang)`, `EDHI.loc()`, `EDHI.usd()`. Üstte `DONATE` ve `CONTACT` sabitleri: dolunca altbilgide görünür.
- `assets/de.js`: anahtar = İngilizce metin, `{0}` yer tutucu. Karşılığı olmayan metin İngilizce kalır. Site tamam; masada düğme ve pencereler Almanca, oyun kaydı/kart etkisi satırları (~1.200) İngilizce.
- Yeni metin yazarken: `L('Türkçe','English')` + de.js'e İngilizce anahtarla Almanca. Metin üzerinde çalışan regex'lere Almanca karşılığı eklenir.
- Almanca kart metni Scryfall'ın resmi Almanca baskısından (`lang:de`). Yapay zekâ rehberi seçili dilde yazar (`lang` alanı).
- Yazı tipleri kendi sunucumuzda (`assets/fonts`, OFL). Gizlilik sayfası `/privacy/`.
- Reklam için: Google AEA/İngiltere/İsviçre'de sertifikalı onay penceresi ister. Reklam kodu henüz yok. `tara/` AGPL olduğu için reklam betiği oraya konmaz.
- 29 Ara 2026, kullanıcı kararı: **bağış ve reklam şimdilik EKLENMEYECEK.** Kullanıcı istemeden bağış düğmesi, reklam alanı ya da reklam betiği konmaz; `DONATE` boş kalır.
