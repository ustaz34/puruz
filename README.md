# Pürüz

Türkçe metinler için **mantık** denetleyici. Yazım denetleyicisi harflere bakar; Pürüz söylediğinin tutup tutmadığına bakar.

> Sözleşmeyi 14 Ocak Salı imzalıyoruz. Anahtarı cuma gece 12'de alacağız. Üç nedeni var: kira, uzaklık, rutubet ve asansör.

Bu cümlelerde yazım yanlışı yok, ama üç pürüz var: 14 Ocak 2027 perşembe, "cuma gece 12" iki ayrı geceye gelebilir, üç neden denip dört tane sayılmış.

- **Bağımlılığı yok.** Düz JavaScript; kurulum ve derleme gerekmez.
- **Metin cihazından çıkmaz.** Yapay zekâ servisi kullanmaz, kurallar yerelde çalışır.
- **Gerekçesini gösterir.** Her uyarı hesabı ya da iki farklı yorumu yazar.

## Neleri bulur?

| Tür | Kural | Örnek |
|---|---|---|
| Çelişki | `gun-tarih` | 14 Ocak Salı (aslında perşembe) |
| | `olmayan-tarih` | 31 Kasım |
| | `sayim` | "üç neden" deyip dört tane saymak |
| | `pay-toplami` | %40 + %35 + %30 |
| | `para-toplami` | Kalemleri tutmayan "Toplam" satırı |
| | `saat-araligi` | 14.00-15.30 arası, 2 saat |
| | `degisim-orani` | "%20'den %25'e, %5 arttı" (5 puan; oran olarak %25) |
| Çift anlam | `gece-yarisi` | cuma gece 12 |
| | `onumuzdeki` | önümüzdeki cuma |
| | `hafta-sonu` | hafta sonuna kadar |
| | `son-gun` | cumaya kadar (cuma dahil mi?) |
| | `ileri-almak` | toplantıyı iki saat ileri aldık |
| | `belirsiz-saat` | saat 7'de buluşalım |
| | `ust-uste-indirim` | %50 + %20 indirim |
| Kopuk adım | `kullanilmayan` | Listede olup hiç kullanılmayan malzeme |
| | `gec-isitma` | Pişirme adımında ilk kez anılan "önceden ısıtılmış fırın" |
| | `toplam-sure` | "40 dakikada hazır", adımlar 50 dakika |
| | `olmayan-adim` | Beş adımlık tarifte "7. adım" |
| | `kalani-yok` | Hiç ayrılmamış şekerin "kalanı" |

## Kullanım

**Sayfa olarak:** depoyu indir, içinde bir sunucu başlat ve `http://localhost:8000` adresini aç.

```bash
python3 -m http.server
```

**Komut satırında** (Node 20 ve üstü):

```bash
node bin/puruz.js ornekler/tarif.txt
```

Pürüz varsa çıkış kodu 1 olur. `--json`, `--kapat kural1,kural2`, `--bugun 2027-01-05` ve `--kurallar` seçenekleri vardır.

**Kod içinde:**

```js
import { denetle, duzelt } from './src/index.js'

const metin = '14 Ocak Salı görüşelim.'
const [bulgu] = denetle(metin, { bugun: new Date(2026, 11, 29) })
bulgu.baslik          // "14 Ocak salı değil, perşembe"
duzelt(metin, bulgu)  // "14 Ocak Perşembe görüşelim."
```

## Sınırları

Pürüz metni anlamaz, bilinen kalıpları tanır. Uyarı çıkmaması metnin doğru olduğunu göstermez. Emin olmadığında susmaya çalışır: yaklaşık 23 bin cümlelik iki açık derlemde ([BOUN](https://github.com/UniversalDependencies/UD_Turkish-BOUN), [Kenet](https://github.com/UniversalDependencies/UD_Turkish-Kenet)) toplam 5 uyarı verir. Bu ölçüm tek tek cümleler içindir; liste ve tarif kuralları yalnız elle yazılmış örneklerle sınandı.

Yılı yazılmamış tarihte en yakın geçmiş ve gelecek yıla bakar; eski bir metinde bu yanıltabilir.

## Katkı

En değerli katkı gerçek bir örnektir: yakalamadığı bir pürüz ya da boşuna verdiği bir uyarı. Yeni kural için:

1. `src/kurallar/` altında bulgu üreten bir işlev yaz.
2. `src/index.js` içindeki `KURALLAR` listesine ekle.
3. `test/puruz.test.js` içindeki `ORNEK` tablosuna hem yakalaması hem susması gereken metinler koy. Örneği olmayan kural testten geçmez.

```bash
npm test
```

## In English

Pürüz ("snag") is a logic linter for Turkish prose. It flags internal contradictions (weekday/date mismatches, sums that don't add up, "three reasons" followed by four), phrases two people may read differently ("Friday midnight"), and recipes whose steps don't work in order. Zero dependencies, runs locally, no AI service.

## Lisans

[MIT](LICENSE)
