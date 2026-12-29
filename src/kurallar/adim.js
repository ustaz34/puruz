// Kopuk adım: tarif ya da talimat, yazıldığı sırayla uygulanınca tutmuyor.
import { BAS, SON, SAYI, HARF, cekimli, kucult, sayiOku } from '../dil.js'
import { bul } from '../metin.js'
import { sureYaz } from './celiski.js'

const BIRIM = 'su bardağı|çay bardağı|kahve fincanı|yemek kaşığı|tatlı kaşığı|çay kaşığı|kg|kilo|gr|gram|g|ml|litre|lt|adet|tane|diş|demet|paket|tutam|dilim|avuç|fiske|bardak|kaşık|baş|dal|yaprak|kutu|metre|cm|mm|parça'
const NITELIK = /^(?:orta boy|orta|büyük|küçük|boy|taze|kuru|ince|kalın|sıcak|soğuk|ılık|az|biraz|bir miktar|yeteri kadar|toz|sıvı|eritilmiş|doğranmış|rendelenmiş|oda sıcaklığında)\s+/

/** "2 su bardağı un (elenmiş)" → "un" */
export function malzemeAdi(satir) {
  let s = kucult(satir).replace(/\(.*?\)/g, ' ').split(/,(?!\d)|[;:]/)[0].trim()
  s = s.replace(new RegExp(`^(?:yaklaşık\\s+)?(?:${SAYI}|yarım|çeyrek|\\d+\\/\\d+)(?:\\s?[-–/]\\s?\\d+)?(?:\\s+buçuk)?\\s*`), '')
  s = s.replace(new RegExp(`^(?:${BIRIM})\\s+`), '')
  while (NITELIK.test(s)) s = s.replace(NITELIK, '')
  return s.trim()
}

const MALZEME_BASLIGI = /^\s*(?:#+\s*)?(?:gerekli\s)?(?:malzemeler|malzeme listesi|içindekiler)\s*:?\s*$/
const YAPILIS_BASLIGI = /^\s*(?:#+\s*)?(?:yapılışı|yapılış|hazırlanışı|hazırlanış|yapımı|tarif)\s*:?\s*$/

/** Numarasız tarif: başlık altındaki satırlar malzeme, düz yazıdaki her cümle bir adımdır. */
function duzTarif({ satirlar, cumleler }) {
  const m = satirlar.findIndex((s) => MALZEME_BASLIGI.test(s.kucuk))
  const y = satirlar.findIndex((s, i) => i > m && YAPILIS_BASLIGI.test(s.kucuk))
  if (m < 0 || y < 0) return null
  const malzeme = satirlar.slice(m + 1, y).filter((s) => !s.bos && !/:\s*$/.test(s.kucuk))
  const son = satirlar.findIndex((s, i) => i > y + 1 && s.bos && satirlar[i - 1].bos)
  const bitis = son < 0 ? Infinity : satirlar[son].bas
  const adimlar = cumleler.filter((c) => c.bas > satirlar[y].bas && c.bas >= satirlar[y].son && c.bas < bitis).map((c, i) => ({ ...c, numara: i + 1 }))
  return malzeme.length > 1 && adimlar.length ? { sirali: false, adimlar, malzeme } : null
}

/** Malzeme listesi ve ardından gelen sıralı adımlar varsa bunları verir. */
function* talimatlar(belge) {
  const { listeler } = belge
  let bulundu = false
  for (let i = 0; i < listeler.length; i++) {
    const adimlar = listeler[i]
    if (!adimlar.sirali || adimlar.maddeler.length < 2) continue
    bulundu = true
    const once = listeler[i - 1]
    const baslik = once?.onceki?.kucuk ?? ''
    yield { sirali: true, adimlar: adimlar.maddeler, malzeme: once && !once.sirali && /malzeme|içindekiler|gerekli|parçalar|kutudan/.test(baslik) ? once.maddeler : null }
  }
  const duz = bulundu ? null : duzTarif(belge)
  if (duz) yield duz
}

const eslesir = (ad, metin) => {
  if (new RegExp(cekimli(ad)).test(metin)) return true
  // "ayçiçek yağı" listede, "yağı" adımda: son sözcük (iyelik eki atılarak) yeter.
  const son = ad.split(/\s+/).at(-1)
  const kok = son.replace(/(?<=[a-zçğıöşü]{2})(?:s[ıiuü]|[ıiuü])$/, '')
  if (ad.includes(' ') && (new RegExp(cekimli(son)).test(metin) || new RegExp(cekimli(kok)).test(metin))) return true
  return ad.includes(' ') && new RegExp(cekimli(ad.split(/\s+/)[0])).test(metin)
}

export function* kullanilmayan(belge) {
  for (const { adimlar, malzeme } of talimatlar(belge)) {
    if (!malzeme) continue
    const hepsi = adimlar.map((a) => a.kucuk).join('\n')
    // "Tüm malzemeleri karıştırın" her şeyi kapsar.
    if (/(tüm|bütün|kalan|diğer|geri kalan)\s(?:kuru\s|sıvı\s)?(malzeme|parça)|(malzeme|parça)lerin?\s(hepsi|tamamı)|her şeyi/.test(hepsi)) continue
    for (const m of malzeme) {
      const adlar = malzemeAdi(m.ham).split(/\s(?:ve|veya|ya da)\s/).filter((a) => a.length > 1)
      const eksik = adlar.filter((ad) => !eslesir(ad, hepsi))
      if (!eksik.length) continue
      yield {
        bas: m.bas, son: m.son, baslik: `${eksik.join(' ve ')} hiç kullanılmıyor`,
        neden: 'Listede var ama adımların hiçbirinde geçmiyor. Ya bir adım unutulmuş ya da listede fazla.',
      }
    }
  }
}

export function* gecIsitma(belge) {
  for (const { sirali, adimlar } of talimatlar(belge)) {
    if (!sirali) continue
    const pisir = adimlar.findIndex((a) => /fırın/.test(a.kucuk) && /pişir|sür|ver|koy|at/.test(a.kucuk) && !/ısıt/.test(a.kucuk.replace(/önceden\sısıtılmış|ısıtılmış|ısıttığınız/g, '')))
    const isit = adimlar.findIndex((a) => /fırın/.test(a.kucuk) && /ısıtın|ısıtıl?ır|ısıtmaya|ısıt(?=[.,;\s]|$)/.test(a.kucuk))
    if (pisir < 0) continue
    if (isit === -1) {
      const a = adimlar[pisir], b = [...bul(`(?:önceden\\s)?ısıtılmış(?:\\s[\\d°c]+)*`, a.kucuk, a.bas)][0]
      if (b) yield {
        bas: b.bas, son: b.son, baslik: 'Fırının ısınması gerektiği burada söyleniyor',
        neden: `${pisir + 1}. adıma gelen kişinin fırını hâlâ soğuk. Isıtmayı söyleyen ayrı bir adım yok.`, oneri: 'En başa "Fırını ısıtın" adımı ekle.',
      }
    } else if (isit >= pisir - 1 && isit > 0) {
      const a = adimlar[isit]
      yield {
        bas: a.bas, son: a.son, baslik: 'Fırın geç ısıtılıyor',
        neden: `Isıtma ${isit + 1}. adımda, pişirme ${pisir + 1}. adımda. Arada fırının ısınmasına yetecek iş yok; okuyan bekleyecek.`, oneri: 'Isıtmayı başa al.',
      }
    }
  }
}

const SURE = `${BAS}(?<n>${SAYI}|yarım)(?:\\s?[-–]\\s?(?<n2>\\d+))?(?<bc>\\sbuçuk)?\\s(?<br>dakika|dk|saat)`
const dakika = (g) => ((g.n === 'yarım' ? 0.5 : sayiOku(g.n)) + (g.bc ? 0.5 : 0)) * (g.br === 'saat' ? 60 : 1)

export function* toplamSure(belge) {
  const t = [...talimatlar(belge)]
  if (t.length !== 1) return
  const { adimlar } = t[0]
  const iddia = [...bul(`(?:${SURE}[${HARF}']*\\s(?:hazır|biter|bitir|yapıl|kurul)|(?:toplam|hazırlama)\\ssüre(?:si)?:?\\s${SURE.replace(/\?<(\w+)>/g, '?<$1x>')})`, belge.kucuk)][0]
  if (!iddia || iddia.bas >= adimlar[0].bas) return
  const g = iddia.g
  const denen = g.n ? dakika(g) : dakika({ n: g.nx, bc: g.bcx, br: g.brx })
  const sureler = adimlar.flatMap((a) =>
    // "Bu sırada" ile koşut giden adımın süresi toplama girmez; "her 10 dakikada bir" süre değildir.
    /bu sırada|bu arada|beklerken|pişerken|aynı anda/.test(a.kucuk) ? []
      : [...bul(`${SURE}(?!'?[${HARF}]*\\sbir${SON})`, a.kucuk)].map((b) => dakika(b.g)))
  const toplam = sureler.reduce((x, y) => x + y, 0)
  if (sureler.length < 1 || toplam <= denen) return
  yield {
    bas: iddia.bas, son: iddia.son, baslik: `Adımlar ${sureYaz(toplam)} sürüyor, ${sureYaz(denen)} değil`,
    neden: `Yalnız süresi yazılan adımlar ${sureler.map(sureYaz).join(' + ')} = ${sureYaz(toplam)} ediyor; elle yapılan işler buna dahil değil.`,
  }
}

export function* olmayanAdim(belge) {
  for (const { sirali, adimlar } of talimatlar(belge)) {
    if (!sirali) continue
    for (const a of adimlar) for (const b of bul(`${BAS}(?<n>\\d{1,2})\\.\\sadım[${HARF}]*`, a.kucuk, a.bas)) {
      const n = +b.g.n
      if (adimlar.some((x) => x.numara === n) && n !== a.numara) continue
      yield {
        bas: b.bas, son: b.son, baslik: n === a.numara ? 'Adım kendisine gönderiyor' : `${n}. adım yok`,
        neden: n === a.numara ? 'Bu adım okuyanı yine kendisine yolluyor; numaralar kaymış olabilir.' : `Talimat ${adimlar.length} adımdan oluşuyor. Bir adım silinmiş ya da numaralar kaymış olabilir.`,
      }
    }
  }
}

export function* kalaniYok(belge) {
  for (const { adimlar, malzeme } of talimatlar(belge)) {
    if (!malzeme) continue
    for (const m of malzeme) {
      const ad = malzemeAdi(m.ham)
      if (ad.length < 2) continue
      const kalip = `${BAS}(?:geri\\s)?kalan\\s${cekimli(ad).slice(BAS.length)}`
      const i = adimlar.findIndex((a) => new RegExp(kalip).test(a.kucuk))
      if (i < 0) continue
      const once = adimlar.slice(0, i + 1).map((a, j) => (j < i ? a.kucuk : a.kucuk.slice(0, a.kucuk.search(new RegExp(kalip))))).join('\n')
      // "5 dakika çırpın" bir miktar değildir; sayı malzemenin hemen önünde olmalı.
      const kismi = new RegExp(`yarısı|bir kısmı|biraz|çoğu|üçte|çeyre|azar|ayır|${BAS}(?:${SAYI}|yarım)\\s(?:(?:${BIRIM})\\s)?${cekimli(ad)}`)
      const gecen = once.split(/[.\n]/).filter((c) => eslesir(ad, c))
      if (gecen.some((c) => kismi.test(c))) continue
      const b = [...bul(kalip, adimlar[i].kucuk, adimlar[i].bas)][0]
      yield {
        bas: b.bas, son: b.son, baslik: `Geriye ${ad} kalmıyor`,
        neden: gecen.length ? 'Daha önceki adım bir kısmını ayırmayı söylemediği için okuyan hepsini kullanmış olur.' : 'Bu adımdan önce hiç kullanılmadı; "kalan" neyin kalanı belli değil.',
        oneri: 'İlk geçtiği yere ne kadarının kullanılacağını yaz.',
      }
    }
  }
}
