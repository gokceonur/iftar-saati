# İftar Saati

Türkiye'nin 81 ili için canlı iftar ve sahur geri sayımı: [iftarsaati.gokceonur.com](https://iftarsaati.gokceonur.com)

Site tamamen static. Astro her il için bir HTML sayfası üretir, GitHub Pages yayınlar. Server ve database yok.

## Komutlar

Node.js 22.23.4 ya da üstü gerekir.

| Komut | Ne yapar |
| :-- | :-- |
| `npm install` | Dependency'leri kurar |
| `npm run dev` | Dev server'ı açar |
| `npm run build` | Siteyi `dist/` altına üretir |
| `npm run check` | Type check |
| `npm test` | Unit test'ler |
| `npm run test:e2e` | Browser test'leri. Önce `npm run build` gerekir. Port doluysa: `PORT=5000 npm run test:e2e` |
| `npm run fetch-data` | Vakitleri Diyanet'ten yeniden indirir |

## Yılda bir kez: yeni vakitler

Data 31 Aralık 2027'ye kadar. Bu tarihten sonra site "yayımlanmış vakit yok" der ve yanlış saat göstermez.

1. Diyanet yeni yılın tablosunu yayınlayınca (genelde Aralık ayında) `npm run fetch-data` çalıştır. Yaklaşık 4 dakika sürer.
2. `npm test` çalıştır. Test'ler 81 ilin her gününü kontrol eder.
3. Tarihe bağlı bazı test'ler 2027 değerlerini bekler, onları yeni yıla göre güncelle.
4. `src/data/` altındaki değişikliği commit'le.

Script herhangi bir ilde eksik gün, bozuk saat ya da farklı bir takvim görürse hiçbir dosyayı yazmaz.

## Kod nerede

| Klasör | İçerik |
| :-- | :-- |
| `src/data/` | Vakitler, hicri ay başlangıçları, iller, il sınırları |
| `src/lib/` | Saf (pure) logic. DOM yok, "şimdi" her zaman parametre olarak gelir |
| `src/client/` | Browser'da çalışan kod. `app.ts` tek saat kaynağıdır ve diğer parçaları günceller |
| `src/components/` | Sayfanın bölümleri |
| `src/pages/` | `[city].astro` il sayfaları, `data/` ülke geneli vakitler, `takvim/` `.ics` dosyaları |
| `public/sw.js` | Offline çalışma |
| `scripts/` | Data indirme ve parse etme |

Bilinmesi gereken üç kural:

- **Türkiye saati.** Türkiye 2016'dan beri bütün yıl UTC+3. `src/lib/clock.ts` bu yüzden sade aritmetik kullanır ve cihazın time zone'una bakmaz.
- **Hicri takvim hesaplanmaz.** Ay başlangıçları Diyanet tablosundan okunur. Ramazan, bayram ve kandiller bu listeden türetilir.
- **Vakitler paketlidir.** Her gün 24 rakamlık bir string: imsak, güneş, öğle, ikindi, akşam, yatsı.

## Kaynaklar

- Vakitler: [Diyanet İşleri Başkanlığı](https://namazvakitleri.diyanet.gov.tr)
- İl sınırları: [Natural Earth](https://www.naturalearthdata.com), public domain. `mapshaper` ile sadeleştirildi: harita için %14, konum için %40.
- Sınır ilçelerinin koordinatları (`src/data/border-towns.json`): [Wikidata](https://www.wikidata.org), CC0.
- Font: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License. Yalnız Türkçe karakterleri içeren bir subset.
