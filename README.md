# Pürüz

Türkçe metinler için **mantık** denetleyici. Yazım denetleyicisi harflere bakar; Pürüz söylediğinin tutup tutmadığına bakar.

> Sözleşmeyi 14 Ocak Salı imzalıyoruz. Anahtarı cuma gece 12'de alacağız. Üç nedeni var: kira, uzaklık, rutubet ve asansör.

Bu cümlelerde yazım yanlışı yok, ama üç pürüz var: 14 Ocak 2027 perşembe, "cuma gece 12" iki ayrı geceye gelebilir, üç neden denip dört tane sayılmış.

![Pürüz bir mesajda dört pürüz bulmuş; "cuma gece 12" ifadesinin iki yorumunu tarihleriyle gösteriyor](gorseller/mesaj.png)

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

## Ekran görüntüleri

Tarifte unutulan malzemeyi, geç söylenen fırını ve tutmayan süreyi bulur:

![Pürüz bir kek tarifinde dört kopuk adım bulmuş](gorseller/tarif.png)

Telefonda ve koyu temada:

<p>
  <img src="gorseller/telefon.png" width="320" alt="Telefonda koyu temada metin ve altı çizili pürüzler">
  <img src="gorseller/telefon-liste.png" width="320" alt="Telefonda koyu temada bulunan pürüzlerin listesi">
</p>

## Kurulum ve kullanım

[Node.js](https://nodejs.org) 20 ya da üstü ve Git gerekir.

### Bilgisayarında

```bash
npm install -g git+https://github.com/ustaz34/puruz.git
```

```bash
puruz mesaj.txt
```

Pürüz varsa çıkış kodu 1 olur. `--json`, `--kapat kural1,kural2`, `--bugun 2027-01-05` ve `--kurallar` seçenekleri vardır.

Ekran görüntülerindeki arayüz için depoyu indir, klasöründe aşağıdaki komutu çalıştır ve `http://localhost:8000` adresini aç:

```bash
python3 -m http.server
```

### Yapay zekâ araçlarında

Pürüz bir MCP sunucusu olarak çalışır. Yapay zekâ anlam çelişkilerine bakarken takvim ve hesabı Pürüz kesin kurallarla denetler.

Claude Code için:

```bash
claude mcp add puruz -- npx -y github:ustaz34/puruz --mcp
```

MCP destekleyen diğer uygulamaların ayar dosyası için:

```json
{
  "mcpServers": {
    "puruz": { "command": "npx", "args": ["-y", "github:ustaz34/puruz", "--mcp"] }
  }
}
```

Bu kullanımda metni zaten yapay zekâ uygulamana vermiş olursun; Pürüz'ün kendisi yine hiçbir yere veri göndermez.

### Kendi programında

```bash
npm install git+https://github.com/ustaz34/puruz.git
```

```js
import { denetle, duzelt } from 'puruz'

const metin = '14 Ocak Salı görüşelim.'
const [bulgu] = denetle(metin, { bugun: new Date(2026, 11, 29) })
bulgu.baslik          // "14 Ocak salı değil, perşembe"
duzelt(metin, bulgu)  // "14 Ocak Perşembe görüşelim."
```

Başka bir dilde yazıyorsan `puruz --json dosya.txt` çıktısını oku.

## Sınırları

Pürüz metni anlamaz, bilinen kalıpları tanır. Uyarı çıkmaması metnin doğru olduğunu göstermez. "Ali tek çocuk. Ablası dün geldi." gibi anlamı bilmeyi gerektiren çelişkileri göremez.

Emin olmadığında susmaya çalışır: yaklaşık 23 bin cümlelik iki açık derlemde ([BOUN](https://github.com/UniversalDependencies/UD_Turkish-BOUN), [Kenet](https://github.com/UniversalDependencies/UD_Turkish-Kenet)) toplam 5 uyarı verir. Bu ölçüm tek tek cümleler içindir; liste ve tarif kuralları yalnız elle yazılmış örneklerle sınandı. Günlük metinlerde ne kadarını yakaladığına dair geniş bir ölçüm henüz yok.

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

Pürüz ("snag") is a logic linter for Turkish prose. It flags internal contradictions (weekday/date mismatches, sums that don't add up, "three reasons" followed by four), phrases two people may read differently ("Friday midnight"), and recipes whose steps don't work in order. Zero dependencies, runs locally, no AI service. Works as a CLI, a JavaScript library and an MCP server.

## Lisans

[MIT](LICENSE)
