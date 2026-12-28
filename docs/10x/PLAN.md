# İftar Saati 10x planı

Tarih: 27 Aralık 2026. Branch: `opus-10x`.

## Ürün ne, ne kalacak

İftar Saati, 81 il için canlı iftar ve sahur geri sayımı gösteren Türkçe bir web sitesi.
Şunlar aynı kalıyor: isim, domain, Türkçe dil, büyük geri sayım, 81 il, iftarı açan illerin sırası, vakit tablosu, koyu lacivert ve altın renkleri, hilal logosu.

## Bugünkü hal

Screenshot'lar `docs/10x/before/` altında. En önemli gözlem şu: site bugün çalışmıyor.
27 Aralık 2026'da açan kullanıcı "Ramazan'ın 312. Günü" ve "Ramazan Bayramınız Mübarek Olsun" yazısını görüyor. Geri sayım yok.
Ramazan 2027, 8 Şubat'ta başlıyor. Yani 43 gün var ve eldeki data geçmiş yıla ait.

## Zayıflıklar, öncelik sırasıyla

### P0: Ürün yanlış ya da boş bilgi gösteriyor

| # | Sorun | Kanıt |
|---|---|---|
| 1 | Ramazan dışında ürün boş ve yanlış. | `before/off-season-today-*.png` |
| 2 | 2027 için data yok. 2026 datası da eksik: ilk 11 ile 17 gün hiç yok, her ilde farklı günden başlıyor. | `src/data/ramadan/*.json` 13 ile 19 gün içeriyor |
| 3 | Bayramın 1. günü Ramazan sayılıyor. Site 20 Mart 2026'da "İftara kalan süre" gösterdi. O gün oruç tutulmaz. | `before/bayram-day1-bug-*.png`, data'da `hijriDate: 1.10.1447` |
| 4 | Üst banner ve il listesi build anında hesaplanıyor. Yeni deploy yoksa ertesi gün yanlış gün ve yanlış saatler görünüyor. | `before/ramadan-next-day-stale-build-*.png`: 14 Mart'ta hâlâ "22. Gün" |
| 5 | Yarının tarihi `toISOString()` ile hesaplanıyor. Türkiye'nin batısındaki time zone'larda bir gün kayıyor. | `countdown-island.ts` |

### P1: Kullanım

| # | Sorun |
|---|---|
| 6 | Sayfa açılınca tabloya kayıyor, geri sayım ekrandan çıkıyor (desktop'ta 162px, mobile'da 209px). |
| 7 | Konum izni sormadan açılışta isteniyor. İzin varsa kullanıcının elle seçtiği ili her açılışta eziyor. |
| 8 | Mobile'da tablo sağdan kesik, Yatsı sütunu görünmüyor. |
| 9 | İl listesi 30 saniyede bir kendi kendine kayıyor, kullanıcının scroll'unu bozuyor. |
| 10 | 81 il düz bir `<select>` içinde. Arama yok, plaka kodu yok. |
| 11 | İftar anı için bir state yok. Sayaç sıfırlanır sıfırlanmaz "Sahura 10 saat" yazıyor. |
| 12 | "Sahura kalan süre" aslında imsaka kalan süreyi gösteriyor. |
| 13 | Data yüklenmezse kullanıcı hiçbir şey görmüyor, hata sadece console'a yazılıyor. |
| 14 | Üç yerde aynı ilin adı farklı yazılıyor: "İstanbul" ve "İSTANBUL". |

### P2: Eksik feature'lar

| # | Eksik |
|---|---|
| 15 | İl sayfaları yok. "Ankara iftar saati" araması için URL, title ve static içerik yok. |
| 16 | Hatırlatma yok. |
| 17 | Offline çalışmıyor, ana ekrana eklenemiyor. |
| 18 | İmsakiye yazdırılamıyor, paylaşılamıyor. |
| 19 | Türkiye geneli sadece küçük bir şerit. İftarın doğudan batıya ilerlemesi görünmüyor. |
| 20 | Kadir Gecesi, kandiller ve bayram bilgisi yok. |

### P3: Visual design ve accessibility

| # | Sorun |
|---|---|
| 21 | Genel bir koyu dashboard görünümü var, ürünün konusunu anlatan bir görsel fikir yok. |
| 22 | Light mode yok. |
| 23 | Contrast yetersiz: `#5c5b58` / `#0f1117` oranı 2.8:1. WCAG AA 4.5:1 ister. |
| 24 | `h1` yok, focus stili yok, `outline: none` var, `prefers-reduced-motion` yok sayılıyor. |

### P4: Code quality ve performance

| # | Sorun |
|---|---|
| 25 | Aynı 81 koordinat iki dosyada. Aynı data hem `src/data` hem `public/data` altında. |
| 26 | `time-utils.ts` ve `geo-utils.ts` hiç kullanılmıyor. Aynı fonksiyonlar island'larda tekrar yazılmış. |
| 27 | `fetch-data.ts` kendi source code'unu regex ile değiştiriyor. |
| 28 | Hiç test yok, type check yok. CI doğrudan deploy ediyor. |
| 29 | Google Fonts render'ı blokluyor ve üçüncü tarafa istek atıyor. |
| 30 | README, Astro template'inin README'si. |

## Yapılacaklar

### Aşama 1: Data ve logic
- [x] 1.1 Diyanet'in yıllık resmi tablosunu indiren yeni script. 81 il, 27 Aralık 2026 - 31 Aralık 2027. Yazmadan önce doğrulama.
- [x] 1.2 Tek kaynak: `src/data/`. `public/data` kopyası ve eski dosyalar silindi.
- [x] 1.3 Saf (pure) logic modülleri: Türkiye saati, vakit bulma, hicri takvim, geri sayım state'i.
- [x] 1.4 Bu modüllere unit test.

### Aşama 2: Design system ve sayfa
- [x] 2.1 Token'lar: typography, color, spacing, radius, motion. Light ve dark theme, otomatik ve elle seçim.
- [x] 2.2 Hero: o ilin gerçek vakitlerine göre renk değiştiren gökyüzü, ufuk çizgisi, güneş ya da ay.
- [x] 2.3 Geri sayım state'leri: iftar, iftar anı, imsak, bayram, sıradaki vakit, data yok.
- [x] 2.4 Günün 6 vakti ve oruç süresi.
- [x] 2.5 Mobile, tablet, desktop layout.

### Aşama 3: Feature'lar
- [x] 3.1 81 il için ayrı static sayfa. Her sayfada o ilin imsakiyesi HTML içinde.
- [x] 3.2 İl seçici: arama, plaka kodu, isteğe bağlı konum, konum hataları için mesaj.
- [x] 3.3 Türkiye haritası: iftarın doğudan batıya ilerlemesi, saat kaydırıcısı, sıralı il listesi. Loading ve error state.
- [x] 3.4 Ramazan bölümü: ay evreleriyle 29 gün, yaklaşan mübarek günler.
- [x] 3.5 İmsakiye ve aylık vakit tablosu.
- [x] 3.6 Takvime ekleme (`.ics`, hatırlatmalı), yazdırma, paylaşma.
- [x] 3.7 Sofra modu: tam ekran sayaç, ekran açık kalır, vakit girince isteğe bağlı ses.
- [x] 3.8 PWA: manifest, icon'lar, offline çalışma.

### Aşama 4: Kalite
- [x] 4.1 SEO: canonical, sitemap, robots, Open Graph görseli, structured data, 404 sayfası.
- [x] 4.2 Accessibility: axe taraması, klavye, contrast, reduced motion.
- [x] 4.3 End-to-end test'ler: gerçek browser, farklı tarihler ve time zone'lar.
- [x] 4.4 CI: deploy'dan önce type check, test ve build.
- [x] 4.5 README, dead code temizliği.
- [x] 4.6 After screenshot'ları, son tur, `REPORT.md`.

## Design yönü

Referanslar: Lumy (güneş yörüngesi ve geri sayım), Apple Weather (ufuk çizgisi), Superwhisper (alacakaranlık gradient'i, büyük sahne içinde kısa metin).

| Karar | Kaynak | Neden |
|---|---|---|
| Hero bir gökyüzü. Rengi ve güneşin yeri ilin o günkü vakitlerinden hesaplanıyor. | Lumy, Apple Weather | İftar ve imsak zaten gökyüzü olayları. Süs değil, bilgi. |
| Koyu lacivert zemin ve altın vurgu kalıyor. | Mevcut kimlik | Ürün tanınmalı. |
| Altın sadece iftar, akşam ve seçili öğe için kullanılıyor. | Superwhisper'daki renk rolü disiplini | Kullanıcı altını gördüğünde "iftar" anlamalı. |
| Ramazan ilerlemesi ay evreleriyle gösteriliyor. | Hicri ayın kendisi | Ayın n. günü, ayın n. evresidir. |
| Tek font ailesi: Archivo (variable width). | Basılı imsakiye ve tarife geleneği | Dar rakamlar 8 sütunu mobile'a sığdırıyor, geniş rakamlar sayaçta kullanılıyor. |
| Light mode soğuk gri mavi, krem değil. | Refero anti-slop kuralı | Gökyüzü paletiyle uyumlu. |

## Kararlar ve notlar

1. **Data kaynağı.** Eski script `ezanvakti.emushaf.net` kullanıyordu, bu API sadece 30 gün veriyor. Yeni kaynak Diyanet'in kendi sayfası. Bütün 2027 yılı orada. İki kaynak 7 ilde karşılaştırıldı, fark yok.
2. **Ramazan dışı.** Ürün yıl boyu çalışıyor. Ramazan dışında sayaç sıradaki vakti gösterir, Ramazan'a kalan gün de görünür.
3. **Kıble, Kur'an, zikirmatik yok.** Ürün iftar saati ürünü. Bunlar onu başka bir ürün yapar.
4. **Vakit hesaplanmıyor.** Data bitince site tahmini saat göstermez, "yayımlanmış vakit yok" der ve Diyanet'e link verir. Yanlış iftar saati, saat göstermemekten daha kötü.
5. **Her il ayrı sayfa.** Eskiden il değişince üç ayrı `fetch` yapılıyordu. Şimdi il değiştirmek normal bir link. Loading state'i, race condition'ı ve kodu azalttı.
6. **Konum sadece istenince.** Açılışta izin istemek kullanıcıyı korkutuyor ve elle seçilen ili eziyordu.
7. **Hatırlatma takvimle.** Web push için server gerekir, site static. Telefonun takvimi kapalı ekranda da çalışır.
8. **Türkiye saati sabit UTC+3.** `Intl` ile string parse etmek yerine sade aritmetik. Time zone bug'ının kaynağı buydu.
9. **Page transition denendi, çıkarıldı.** Ana sayfadaki yönlendirme ile çakışıp console'a hata yazıyordu.
10. **Astro 7'ye geçildi.** Güvenlik uyarılarının çoğu Astro 5 ve Vite 6'dan geliyordu. Geçiş, type checker'ın bozuk bir dependency'sini de düzeltti.
11. **Ayrı bir linter eklenmedi.** `astro check` strict TypeScript ile çalışıyor. Bu boyutta ikinci bir araç bakım yükü getirir.
12. **Konum için ayrı sınır dosyası.** Haritadaki sade sınırlar kıyı ilçelerini dışarıda bırakıyordu. Detaylı sınırlar (68 KB) sadece "Konumumu kullan" denince yükleniyor.
13. **"İmsaka" yerine "imsak vaktine".** "İmsaka" mı "imsake" mi olduğunu kesin bir kaynakla doğrulayamadım. Bu yazım tartışmasız.
14. **Sınır ilçeleri için düzeltme listesi.** Natural Earth sınırları 16 ilçeyi yanlış ile koyuyor. Bu ilçelerin 4 km çevresinde ilçenin gerçek ili geçerli. Yarıçap, OpenStreetMap ile karşılaştırılarak seçildi: bu çevredeki hata %81'den %9'a indi.
15. **OpenStreetMap sınırları repo'ya alınmadı.** Daha doğrular, ama lisansları share-alike. Bu yükümlülüğü senin adına kabul etmedim.
16. **`css-what` ve `domutils` `overrides` ile yeni sürüme alındı.** Astro'nun kullandığı `svgo` eski sürümleri istiyor. Site SVG optimizasyonu kullanmıyor, `svgo` yeni sürümlerle ayrıca denendi ve çalıştı.
