// Çelişki: metnin bir yeri başka bir yerini yalanlıyor.
import { BAS, SON, SAYI, SAYI_SOZU, HARF, sayiOku, sayiYaz, bicim } from '../dil.js'
import { bul } from '../metin.js'
import { GUNLER, GUN, GUN_EKI, AYLAR, TARIH, aydakiGun, olasiYillar, buyuk } from '../takvim.js'

export function* gunTarih({ kucuk }, { bugun }) {
  for (const b of bul(`${TARIH}(?<ara>\\s*[,(]?\\s*)(?<ad>${GUN})(?=${GUN_EKI}${SON})`, kucuk)) {
    const ay = AYLAR.indexOf(b.g.ay), gun = Number(b.g.gun)
    const yillar = olasiYillar(bugun, ay, gun, b.g.yil).filter((y) => gun >= 1 && gun <= aydakiGun(y, ay))
    if (!yillar.length) continue
    const denen = GUNLER.indexOf(b.g.ad)
    // Yıl yazılmamışsa hem geçmiş hem gelecek yıl tutmuyorsa çelişki say.
    if (yillar.some((y) => new Date(y, ay, gun).getDay() === denen)) continue
    const t = new Date(yillar[0], ay, gun)
    const dogru = GUNLER[t.getDay()]
    const yakin = [-3, -2, -1, 1, 2, 3].map((k) => new Date(yillar[0], ay, gun + k)).find((x) => x.getDay() === denen)
    const [as, ae] = b.yer('ad')
    yield {
      bas: b.bas, son: ae,
      baslik: `${gun} ${buyuk(b.g.ay)} ${b.g.ad} değil, ${dogru}`,
      neden: `${b.g.yil ? '' : 'Yıl yazmıyor; en yakın yıla baktım. '}${yillar[0]} yılında bu tarih ${dogru} gününe denk geliyor. En yakın ${b.g.ad} ${yakin.getDate()} ${buyuk(AYLAR[yakin.getMonth()])}. Yanlış olan gün de olabilir, tarih de.`,
      duzeltme: kucuk[ae] && new RegExp(`[${HARF}']`).test(kucuk[ae]) ? null : { bas: as, son: ae, yeni: buyuk(dogru) },
    }
  }
}

export function* olmayanTarih({ kucuk }, { bugun }) {
  for (const b of bul(TARIH, kucuk)) {
    const ay = AYLAR.indexOf(b.g.ay), gun = Number(b.g.gun)
    const enCok = ay === 1 && !b.g.yil ? 29 : aydakiGun(Number(b.g.yil ?? bugun.getFullYear()), ay)
    if (gun >= 1 && gun <= enCok) continue
    // "45 martı" büyük olasılıkla tarih değildir.
    if (gun > 31 && kucuk.slice(b.bas, b.son).trim() !== `${b.g.gun} ${b.g.ay}`) continue
    yield {
      bas: b.bas, son: b.son, baslik: 'Takvimde böyle bir gün yok',
      neden: `${buyuk(b.g.ay)}${b.g.yil ? ` ${b.g.yil}` : ''} ${enCok} gün çeker; ${gun} ${buyuk(b.g.ay)} diye bir gün yok.`,
    }
  }
}

// Sayılabilir bir şey haber veren adlar; çekimleri de tanınır.
const SAYILAN = '(?:neden|sebep|sebeb|madde|adım|aşama|kural|öneri|seçenek|seçeneğ|soru|sorun|konu|başlık|başlığ|bölüm|hedef|gerekçe|yol|fark|avantaj|dezavantaj|örnek|örneğ|hata|ürün|kişi|şey|yöntem|risk|ilke)'

export function* sayimTutmuyor({ kucuk, listeler, cumleler }) {
  const kalip = `${BAS}(?<say>${SAYI_SOZU}|\\d{1,2})\\s+(?:(?!ve |ile )[${HARF}]+\\s+)?(?<ne>${SAYILAN})[${HARF}]{0,7}${SON}`
  const bulgu = (b, gercek, adlar) => {
    const [as, ae] = b.yer('say')
    const denen = sayiOku(b.g.say)
    return {
      bas: b.bas, son: b.son,
      baslik: `${buyuk(sayiYaz(denen))} dedin, ${sayiYaz(gercek)} tane saydın`,
      neden: `Ardından gelenler: ${adlar.join('; ')}.`,
      duzeltme: { bas: as, son: ae, yeni: /\d/.test(b.g.say) ? String(gercek) : sayiYaz(gercek) },
    }
  }
  for (const l of listeler) {
    if (!l.onceki || l.maddeler.length < 2) continue
    // Yalnız listeyi tanıtan son cümleye bak; önceki cümledeki sayı listeyle ilgili olmayabilir.
    const c = cumleler.filter((x) => x.bas >= l.onceki.bas && x.son <= l.onceki.son + 1).at(-1)
    if (!c || !/(:|var|şunlar|şöyle)[.\s]*$/.test(c.kucuk)) continue
    const b = [...bul(kalip, c.kucuk, c.bas)].at(-1)
    if (!b || /(en az|en çok|en fazla|yaklaşık|ilk|son)\s*$/.test(kucuk.slice(c.bas, b.bas))) continue
    if (sayiOku(b.g.say) !== l.maddeler.length) yield bulgu(b, l.maddeler.length, l.maddeler.map((m) => kisalt(m.ham)))
  }
  // Satır içi sayım: "üç neden var: a, b, c ve d."
  for (const c of cumleler) {
    const iki = c.kucuk.indexOf(':')
    if (iki < 0) continue
    const kuyruk = c.kucuk.slice(iki + 1).replace(/[.!?…]+\s*$/, '')
    const b = [...bul(kalip, c.kucuk.slice(0, iki), c.bas)].at(-1)
    // Yan cümle ya da ayraç varsa virgül öğe ayırmıyor olabilir: emin değilsen sus.
    if (!b || !/\sve\s|\sile\s/.test(kuyruk) || /[;():]|vb|vs|gibi/.test(kuyruk)) continue
    const ogeler = kuyruk.split(/,(?!\d)|\sve\s/).map((s) => s.trim()).filter(Boolean)
    if (ogeler.length < 2 || ogeler.some((o) => o.split(/\s+/).length > 4)) continue
    if (/(en az|en çok|en fazla|yaklaşık)\s*$/.test(kucuk.slice(c.bas, b.bas))) continue
    if (sayiOku(b.g.say) !== ogeler.length) yield bulgu(b, ogeler.length, ogeler)
  }
}
const kisalt = (s) => (s.length > 32 ? `${s.slice(0, 30).trim()}…` : s.replace(/[.,;]+$/, ''))

const YUZDE = `(?:%\\s?(?<a>\\d+(?:[.,]\\d+)?)|${BAS}yüzde\\s(?<b>${SAYI}))`

export function* payToplami({ kucuk, cumleler, listeler }) {
  const bakilacak = [
    ...cumleler.map((c) => ({ ...c, liste: false })),
    ...listeler.filter((l) => l.maddeler.length > 2).map((l) => {
      const bas = l.maddeler[0].bas, son = l.maddeler.at(-1).son
      return { bas, son, kucuk: kucuk.slice(bas, son), liste: l, once: l.onceki?.kucuk ?? '' }
    }),
  ]
  for (const p of bakilacak) {
    const y = [...bul(YUZDE, p.kucuk, p.bas)]
    if (y.length < 3 || (p.liste && y.length !== p.liste.maddeler.length)) continue
    // Değişim, indirim ve karşılaştırma oranları 100'e tamamlanmak zorunda değildir.
    const cevre = `${p.once ?? ''} ${p.kucuk}`
    if (/art|azal|düş|yüksel|indirim|faiz|zam|kdv|büyü|geril|başarı|doluluk|olasılık|ihtimal|birden fazla/.test(cevre)) continue
    const paylasim = /pay|bölüş|dağıl|dağıt|oluş|toplam|kalan|bütçe|ayır/.test(cevre)
    const t = y.reduce((x, b) => x + sayiOku(b.g.a ?? b.g.b), 0)
    // ±1 yuvarlamadandır. Toplam 100'den çok uzaksa oranlar büyük olasılıkla aynı bütünün payı değildir.
    if (Math.abs(t - 100) <= 1 || Math.abs(t - 100) > (paylasim ? 40 : 10)) continue
    yield {
      bas: y[0].bas, son: y.at(-1).son, baslik: `Paylar %${bicim(t)} ediyor`,
      neden: `${y.map((b) => bicim(sayiOku(b.g.a ?? b.g.b))).join(' + ')} = ${bicim(t)}. Bir bütünün payları 100 etmeli; ${bicim(Math.abs(100 - t))} puan ${t > 100 ? 'fazla' : 'eksik'}.`,
    }
  }
}

const PARA = `(?<t>\\d+(?:[.,]\\d+)*)\\s?(?:tl|₺|lira|euro|€|dolar|\\$)`

export function* paraToplami({ satirlar }) {
  let kalemler = []
  for (const s of satirlar) {
    if (s.bos) continue
    const p = [...bul(PARA, s.kucuk, s.bas)]
    if (/^\s*(genel )?toplam/.test(s.kucuk) && p.length === 1 && kalemler.length > 1) {
      const t = Math.round(kalemler.reduce((a, b) => a + b, 0) * 100) / 100, yazan = sayiOku(p[0].g.t)
      if (t !== yazan) yield {
        bas: s.bas, son: p[0].son, baslik: `Toplam ${bicim(yazan)} değil, ${bicim(t)}`,
        neden: `${kalemler.map(bicim).join(' + ')} = ${bicim(t)}. Ya bir kalem ya da toplam yanlış.`,
        duzeltme: { bas: p[0].yer('t')[0], son: p[0].yer('t')[1], yeni: bicim(t) },
      }
      kalemler = []
    } else if (p.length === 1 && !/indirim|kdv|iade|kapora/.test(s.kucuk)) kalemler.push(sayiOku(p[0].g.t))
    else kalemler = []
  }
}

export function* saatAraligi({ cumleler }) {
  const S = (n) => `(?<s${n}>[01]?\\d|2[0-3])[.:](?<d${n}>[0-5]\\d)`
  const kalip = `${BAS}${S(1)}\\s?(?:[-–—]|ile|'?[dt][ae]n)\\s?${S(2)}(?![\\d.])`
  for (const c of cumleler) {
    const a = [...bul(kalip, c.kucuk, c.bas)]
    const u = [...bul(`${BAS}(?<n>${SAYI})(?<b>\\sbuçuk)?\\s(?<br>saat|dakika)(?:lik|lık|\\ssür[${HARF}]*|${SON})`, c.kucuk, c.bas)]
    if (a.length !== 1 || u.length !== 1 || /mola|ara ver|önce|sonra|her/.test(c.kucuk)) continue
    const { s1, d1, s2, d2 } = a[0].g
    const dk = (s2 * 60 + +d2 - s1 * 60 - d1 + 1440) % 1440
    const denen = (sayiOku(u[0].g.n) + (u[0].g.b ? 0.5 : 0)) * (u[0].g.br === 'saat' ? 60 : 1)
    if (dk === denen) continue
    yield {
      bas: Math.min(a[0].bas, u[0].bas), son: Math.max(a[0].son, u[0].son), baslik: `Bu aralık ${sureYaz(dk)}, ${sureYaz(denen)} değil`,
      neden: `${s1}.${d1} ile ${s2}.${d2} arası ${sureYaz(dk)} sürer.`,
    }
  }
}
export const sureYaz = (dk) => [dk >= 60 && `${Math.floor(dk / 60)} saat`, dk % 60 && `${bicim(dk % 60)} dakika`].filter(Boolean).join(' ') || '0 dakika'

export function* degisimOrani({ cumleler }) {
  const N = '\\d+(?:[.,]\\d+)*'
  for (const c of cumleler) {
    const b = [...bul(`(?<y1>%\\s?)?${BAS}(?<x>${N})\\s?(?:tl|lira|₺)?'?[dt][ae]n\\s(?<y2>%\\s?)?(?<y>${N})\\s?(?:tl|lira|₺)?'?y?[ae]${SON}`, c.kucuk, c.bas)][0]
    if (!b || !/art|yüksel|çık|düş|azal|geril|in(?:di|dir)/.test(c.kucuk)) continue
    const x = sayiOku(b.g.x), y = sayiOku(b.g.y)
    const o = [...bul(YUZDE, c.kucuk, c.bas)].find((p) => p.bas >= b.son || p.son <= b.bas)
    if (!o || !x) continue
    const denen = sayiOku(o.g.a ?? o.g.b), gercek = Math.abs(((y - x) / x) * 100)
    if (Math.abs(denen - gercek) < 1 || /puan/.test(c.kucuk)) continue
    const oranlar = b.g.y1 && b.g.y2
    const aralik = { bas: Math.min(b.bas, o.bas), son: Math.max(b.son, o.son) }
    if (oranlar && Math.abs(denen - Math.abs(y - x)) < 0.01) yield {
      ...aralik, baslik: `Yüzde ${bicim(denen)} değil, ${bicim(denen)} puan`,
      neden: `%${bicim(x)} değerinden %${bicim(y)} değerine geçiş ${bicim(denen)} puandır; oran olarak %${bicim(Math.round(gercek * 10) / 10)} eder. İkisi çok farklı şeyler söyler.`,
      duzeltme: { bas: o.bas, son: o.son, yeni: `${bicim(denen)} puan` },
    }
    else yield {
      ...aralik, baslik: `Değişim %${bicim(denen)} değil, %${bicim(Math.round(gercek * 10) / 10)}`,
      neden: `${bicim(x)} değerinden ${bicim(y)} değerine: fark ${bicim(Math.abs(y - x))}, başlangıca oranı %${bicim(Math.round(gercek * 10) / 10)}.`,
    }
  }
}
