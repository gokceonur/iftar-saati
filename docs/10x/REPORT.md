# İftar Saati 10x raporu

Tarih: 27 Aralık 2026. Branch: `opus-10x`. Push ve deploy yapılmadı.

## Özet

Site bugün boş ve yanlıştı: 27 Aralık'ta "Ramazan'ın 312. Günü" yazıyordu ve geri sayım yoktu.
Şimdi yılın her günü çalışıyor ve Ramazan 2027'ye hazır.
Bütün saatler Diyanet'in resmi tablosundan geliyor: 81 il, 27 Aralık 2026 ile 31 Aralık 2027 arası.

**Yapman gereken tek zorunlu şey:** branch'i merge edip deploy etmek. Ramazan 8 Şubat 2027'de başlıyor, canlıdaki site şu an hâlâ eski halde.

## Before ve after

| Durum | Before | After |
|---|---|---|
| Bugün, Ramazan dışı | [desktop](before/off-season-today-desktop.png), [mobile](before/off-season-today-mobile.png): "312. gün", sayaç yok | [desktop](after/off-season-today-desktop.png), [mobile](after/off-season-today-mobile.png): sıradaki vakte sayaç, Ramazan'a 43 gün |
| İftara doğru | [desktop](before/ramadan-iftar-countdown-desktop.png), [mobile](before/ramadan-iftar-countdown-mobile.png): sayfa kendi kendine kaymış | [desktop](after/ramadan-iftar-countdown-desktop.png), [mobile](after/ramadan-iftar-countdown-mobile.png) |
| İftardan sonra | [desktop](before/ramadan-after-iftar-desktop.png) | [desktop](after/ramadan-after-iftar-desktop.png) |
| Deploy olmadan geçen günler | [desktop](before/ramadan-next-day-stale-build-desktop.png): gün 2 gün geride | [desktop](after/ramadan-next-day-desktop.png): doğru gün |
| Bayramın 1. günü | [desktop](before/bayram-day1-bug-desktop.png): "İftara kalan süre" | [desktop](after/bayram-day1-desktop.png): bayram mesajı, sıradaki vakit |

After görüntülerindeki Ramazan günleri 2027'ye ait, before görüntülerindekiler 2026'ya. İkisi de browser saatini değiştirerek alındı.

Lighthouse (mobile profil, local server) aynı makinede şu sonucu verdi:

| Ölçü | Before | After |
|---|---|---|
| Performance | 93 | 100 |
| Accessibility | 78 | 100 |
| Best practices | 96 | 100 |
| SEO | 100 | 100 |
| Largest Contentful Paint | 3.1 s | 1.2 s |
| Cumulative Layout Shift | 0.035 | 0 |

## Eklenen feature'lar

- **Yıl boyu sayaç.** Ramazan'da iftar ve imsak, diğer günlerde sıradaki vakit.
- **Canlı gökyüzü.** Renkler, güneşin yeri ve ufuk çizgisi ilin o günkü vakitlerinden hesaplanıyor.
- **İftar anı.** Akşam girince 10 dakika boyunca "Hayırlı iftarlar" ([görüntü](after/new-iftar-moment-desktop.png)).
- **81 il sayfası.** `/ankara` gibi. Her sayfada imsakiye HTML içinde, kendi title ve description'ı var.
- **Türkiye haritası.** İftarın doğudan batıya ilerlemesi, saat kaydırıcısı, oynatma, sıralı liste ([görüntü](after/new-country-map-desktop.png)).
- **İl seçici.** Türkçe karaktersiz arama, plaka kodu, isteğe bağlı konum ([görüntü](after/new-city-picker-desktop.png)).
- **Ramazan ayı.** 29 gün, ay evreleriyle. Kadir Gecesi, kandiller ve bayramlar ([görüntü](after/new-ramadan-month-desktop.png)).
- **Aylık vakitler.** Yayımlanmış her ay için tablo.
- **Takvime ekleme.** Hatırlatmalı `.ics` dosyası, yalnız iftar ya da iftar ve imsak ([görüntü](after/new-calendar-dialog-mobile.png)).
- **Sofra modu.** Tam ekran sayaç, ekran açık kalır, vakit girince isteğe bağlı ses ([görüntü](after/new-table-mode-desktop.png)).
- **Yazdırma ve paylaşma.** İmsakiye tek A4 sayfası ([PDF](after/new-print.pdf)).
- **Offline ve ana ekran.** Açılan il internet yokken de çalışır.
- **Light ve dark theme.** Otomatik ya da elle seçim ([görüntü](after/new-light-theme-desktop.png)).

## Düzeltilen bug'lar

1. Ramazan dışında "312. Gün" ve sürekli bayram mesajı.
2. 2026 datasında ilk 11 ile 17 günün eksik olması.
3. Bayramın 1. gününün oruç günü sayılması.
4. Banner ve il listesinin build gününde donması.
5. "Yarın" hesabının Amerika gibi batıdaki time zone'larda bir gün kayması.
6. Sayfanın açılışta tabloya kayması.
7. Konum izninin açılışta istenmesi ve elle seçilen ili ezmesi.
8. Mobile'da Yatsı sütununun kesilmesi.
9. İl listesinin 30 saniyede bir kendi kendine kayması.
10. "Sahura kalan süre" yazıp imsaka saymak.
11. Data yüklenmeyince sessiz kalmak.
12. İl adının bazı yerlerde "İSTANBUL", bazı yerlerde "İstanbul" yazılması.

## Code ve kalite

- Eski island'lar, iki kopya koordinat listesi, iki kopya data ve kullanılmayan iki modül silindi.
- Logic `src/lib/` altında DOM'suz modüllerde. Sayfada tek bir saat kaynağı var.
- Data script'i artık kendi source code'unu değiştirmiyor. Bir ilde hata görürse hiçbir şey yazmıyor.
- CI, deploy'dan önce type check, unit test, build ve browser test'lerini çalıştırıyor.
- Astro 5'ten 7'ye geçildi. `npm audit` 0 uyarı veriyor.

Son çalıştırmanın çıktısı:

```text
$ npm run check
Result (63 files): 0 errors, 0 warnings, 0 hints

$ npm test
Test Files  6 passed (6)
     Tests  164 passed (164)

$ npm run build
84 page(s) built
Complete!

$ npm run test:e2e
1 skipped   (klavye test'i mobile profilde atlanıyor)
54 passed
```

Bunların dışında elle yapılan kontroller:

- 81 il sayfası tek tek açıldı. Sayaç, tablo ve listedeki iftar saati data ile karşılaştırıldı, hepsi aynı.
- Data, 7 ilde ikinci bir kaynakla (`ezanvakti.emushaf.net`) 189 gün karşılaştırıldı, fark yok.
- 162 `.ics` dosyası bağımsız bir parser ile okundu. 7047 event'in saati doğru.
- Site Safari'nin engine'i WebKit'te iPhone profiliyle gezildi.
- Gerçek saatle, baştan sona bir kullanıcı turu yapıldı. Bulunan 5 sorun düzeltildi.
- Kodu ayrı bir reviewer agent okudu. Bulduğu 12 bug düzeltildi, çoğuna test eklendi.

### Review ve son turda bulunup düzeltilenler

Bunlar yeni kodun hatalarıydı, eski sitede yoktu:

- Alanya, Çeşme ve adalar gibi kıyı yerleri "Türkiye dışında" görünüyordu.
- Başka bir ile bakmak, o ili kullanıcının ili olarak kaydediyordu.
- iOS 16'da renkler bozulacaktı. Build artık bu sürüme göre CSS üretiyor.
- Sunucu hatası, telefonda kayıtlı sayfanın yerine geçiyordu.
- Sofra modu ekran okuyucuya kalan süreyi söylemiyordu.
- Günlerce açık kalan sayfa ay sonunda eski tabloda kalıyordu.
- Bayram gününde "Oruç süresi" yazıyordu.
- Sınıra yakın 16 ilçede konum komşu ili açıyordu, örneğin Tuzla'da Kocaeli.
- Yayımlanmış son akşam, o günün vakitleri de ekrandan kalkıyordu ([görüntü](after/new-last-evening-mobile.png)).

## Kararlar

Gerekçeleriyle birlikte [PLAN.md](PLAN.md) içinde. En önemlileri:

- Vakit hesaplanmıyor, sadece resmi tablo gösteriliyor. Data bitince site tahmin yürütmez.
- Hatırlatma push notification ile değil takvimle. Push için server gerekir.
- Kıble, zikirmatik gibi feature'lar eklenmedi. Ürün iftar saati olarak kaldı.

## Bilinen eksikler

- **Konum, kırsal sınır bölgelerinde şaşabilir.** İl sınırları sadeleştirilmiş. OpenStreetMap ile karşılaştırınca yüzölçümünün yaklaşık %7'si komşu ile düşüyor. İlçe merkezleri doğru: kontrol edilen 1509 noktanın hepsi kendi ilinde. Kullanıcı ili elle de seçebilir.
- **İlçe yok.** Saatler il merkezi için. Uzak ilçelerde birkaç dakika fark olabilir, site bunu söylüyor. İlçeler için Diyanet'ten yaklaşık 900 sayfa daha indirmek gerekir. Bu, kullanım koşulları hakkındaki kararına bağlı.
- **Eski iPhone'da denenmedi.** iOS 16 için üretilen CSS kontrol edildi. Bu Mac'te iOS 16 simulator'ı yok, gerçek cihaz gerekir.
- **Data 31 Aralık 2027'de bitiyor.** Yeni yıl için `npm run fetch-data` çalıştırman gerekir. Adımlar README'de.
- **Diyanet sayfası değişirse** script durur ve hata verir, parser'ı güncellemek gerekir.
- **`robots.txt` okunamadı.** Diyanet'in güvenlik duvarı bu dosyayı vermedi, il sayfalarını normal verdi. 81 sayfa bir kez, 2 saniye arayla indirildi. Kullanım koşulları sende netleşmeli.
- **Google Takvim** abonelikte dosyadaki hatırlatmaları almaz. Dialog bunu yazıyor.

## Elle test etmen gerekenler

Bunlar gerçek cihaz ya da canlı domain istiyor:

1. **iPhone:** "Takvim dosyasını aç" Takvim uygulamasını açıyor mu, hatırlatmalar geliyor mu?
2. **iPhone:** Sofra modunda ekran açık kalıyor mu? Sessiz mod açıkken ses çalmayabilir.
3. **iPhone ve Android:** Ana ekrana ekle, sonra uçak modunda aç.
4. **Android:** Paylaş butonu sistem menüsünü açıyor mu?
5. **Deploy'dan sonra:** "Google Takvim'e ekle" linki. Sadece canlı domain'de çalışır.
6. **Deploy'dan sonra:** Bir linki WhatsApp'a yapıştır, önizleme görseli geliyor mu? Google Search Console'a `sitemap.xml` ekle.
7. **Yazıcı:** İmsakiyeyi gerçek kağıda bir kez bas.
