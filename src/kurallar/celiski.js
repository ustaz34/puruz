// Çelişki: metnin bir yeri başka bir yerini yalanlıyor.
import { BAS, SON, SAYI, SAYI_SOZU, HARF, sayiOku, sayiYaz, bicim } from '../dil.js'
import { bul } from '../metin.js'
import { GUNLER, GUN, GUN_EKI, AYLAR, TARIH, aydakiGun, olasiYillar, buyuk } from '../takvim.js'

const GUN_ADI = `(?<ad>${GUN})(?=${GUN_EKI}${SON})`
const RAKAMLI = `${BAS}(?<gun>\\d{1,2})[./](?<ayno>\\d{1,2})[./](?<yil>(?:19|20)\\d\\d)${SON}`
const GUN_TARIH = [
  `${TARIH}\\s*[,(]?\\s*${GUN_ADI}`,
  `${RAKAMLI}\\s*[,(]?\\s*${GUN_ADI}`,
  // "Salı günü (14 Ocak)", "Salı, 14 Ocak": ek almış gün adı ("salıdan 14 Ocak'a") bu kalıba girmez.
  `${BAS}(?<ad>${GUN})(?:\\sgünü)?\\s*[,(]?\\s*(?:${TARIH}|${RAKAMLI.replace(/\?<(\w+)>/g, '?<$1r>')})`,
]

export function* gunTarih({ kucuk }, { bugun }) {
  const gorulen = new Set()
  for (const kalip of GUN_TARIH) for (const b of bul(kalip, kucuk)) {
    const ay = b.g.ay ? AYLAR.indexOf(b.g.ay) : Number(b.g.ayno ?? b.g.aynor) - 1
    const gun = Number(b.g.gun ?? b.g.gunr), yil = b.g.yil ?? b.g.yilr
    const tarihYeri = b.yer(b.g.gun ? 'gun' : 'gunr')[0]
    // "14 Ocak Salı 15 Ocak" gibi dizilerde bir gün adı yalnız bir tarihe bağlanır.
    if (ay > 11 || gorulen.has(tarihYeri) || gorulen.has(b.yer('ad')[0])) continue
    gorulen.add(tarihYeri).add(b.yer('ad')[0])
    const yillar = olasiYillar(bugun, ay, gun, yil).filter((y) => gun >= 1 && gun <= aydakiGun(y, ay))
    if (!yillar.length) continue
    const denen = GUNLER.indexOf(b.g.ad)
    // Yıl yazılmamışsa hem geçmiş hem gelecek yıl tutmuyorsa çelişki say.
    if (yillar.some((y) => new Date(y, ay, gun).getDay() === denen)) continue
    const dogru = GUNLER[new Date(yillar[0], ay, gun).getDay()]
    const yakin = [-3, -2, -1, 1, 2, 3].map((k) => new Date(yillar[0], ay, gun + k)).find((x) => x.getDay() === denen)
    const [as, ae] = b.yer('ad')
    yield {
      bas: b.bas, son: Math.max(b.son, ae),
      baslik: `${gun} ${buyuk(AYLAR[ay])} ${b.g.ad} değil, ${dogru}`,
      neden: `${yil ? '' : 'Yıl yazmıyor; en yakın yıla baktım. '}${yillar[0]} yılında bu tarih ${dogru} gününe denk geliyor. En yakın ${b.g.ad} ${yakin.getDate()} ${buyuk(AYLAR[yakin.getMonth()])}. Yanlış olan gün de olabilir, tarih de.`,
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
const SAYILAN = '(?:neden|sebep|sebeb|madde|adım|aşama|kural|öneri|seçenek|seçeneğ|soru|sorun|konu|başlık|başlığ|bölüm|hedef|gerekçe|yol|fark|avantaj|dezavantaj|örnek|örneğ|hata|ürün|kişi|şey|yöntem|risk|ilke|arkadaş|kardeş|çocuk|çocuğ|renk|reng|şehir|şehr|ülke|kitap|kitab|film|ders|belge|özellik|özelliğ|şart|koşul|amaç|amac|görev|dil|ekip|ekib|misafir|durak|durağ)'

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
  // "Üç şey söyleyeceğim. Birincisi…, ikincisi…"
  const SIRA = ['birincisi', 'ikincisi', 'üçüncüsü', 'dördüncüsü', 'beşincisi', 'altıncısı']
  const ilk = kucuk.search(new RegExp(`${BAS}(?:birincisi|ilki)${SON}`))
  if (ilk >= 0) {
    const kac = 1 + SIRA.slice(1).findLastIndex((x) => new RegExp(`${BAS}${x}${SON}`).test(kucuk.slice(ilk))) + 1
    const c = cumleler.filter((x) => x.bas < ilk).slice(-2).flatMap((x) => [...bul(kalip, x.kucuk, x.bas)]).filter((b) => b.bas < ilk).at(-1)
    const sonuncu = /sonuncusu|son olarak|diğeri|öteki|öbürü/.test(kucuk.slice(ilk))
    if (c && kac > 1 && !sonuncu && sayiOku(c.g.say) !== kac) yield bulgu(c, kac, SIRA.slice(0, kac))
  }
  // Satır içi sayım: "üç neden var: a, b, c ve d."
  for (const c of cumleler) {
    const iki = c.kucuk.indexOf(':')
    if (iki < 0) continue
    const kuyruk = c.kucuk.slice(iki + 1).replace(/[.!?…]+\s*$/, '')
    const b = [...bul(kalip, c.kucuk.slice(0, iki), c.bas)].at(-1)
    // Yan cümle ya da ayraç varsa virgül öğe ayırmıyor olabilir: emin değilsen sus.
    if (!b || /[;():]|vb|vs|gibi/.test(kuyruk)) continue
    const baglac = kuyruk.search(/\s(?:ve|ile|veya|ya da)\s/)
    // Bağlaç son öğeden önce gelmeli; "A ve B'nin durumu, C" iki öğedir ama üç gibi görünür.
    if (baglac < 0 ? !/^\s*\S+(?:,\s\S+){2,}$/.test(kuyruk) : /,(?!\d)|\s(?:ve|ile|veya|ya da)\s/.test(kuyruk.slice(baglac + 3))) continue
    const ogeler = kuyruk.split(/,(?!\d)|\s(?:ve|ile|veya|ya da)\s/).map((s) => s.trim()).filter(Boolean)
    if (ogeler.length < 2 || ogeler.some((o) => o.split(/\s+/).length > 4)) continue
    if (/(en az|en çok|en fazla|yaklaşık)\s*$/.test(kucuk.slice(c.bas, b.bas))) continue
    if (sayiOku(b.g.say) !== ogeler.length) yield bulgu(b, ogeler.length, ogeler)
  }
}
const kisalt = (s) => (s.length > 32 ? `${s.slice(0, 30).trim()}…` : s.replace(/[.,;]+$/, ''))

const YUZDE = `(?:%\\s?(?<a>\\d+(?:[.,]\\d+)?)|${BAS}yüzde\\s(?<b>${SAYI}))`

const KESIR = [['yarısı', 1 / 2], ['üçte biri', 1 / 3], ['üçte ikisi', 2 / 3], ['çeyreği', 1 / 4], ['dörtte biri', 1 / 4], ['dörtte üçü', 3 / 4], ['beşte biri', 1 / 5], ['beşte ikisi', 2 / 5], ['beşte üçü', 3 / 5]]
const kesirKalibi = `${BAS}(?<k>${KESIR.map(([k]) => k).join('|')})(?:'?n[ıiuü])?${SON}`

export function* payToplami({ kucuk, cumleler, listeler }) {
  for (const c of cumleler) {
    const k = [...bul(kesirKalibi, c.kucuk, c.bas)]
    // "Kalanın yarısı" gibi zincirlerde kesirler aynı bütüne ait değildir.
    if (k.length < 3 || !/öde|pay|bölüş|dağıt|ver|düş|ayır|harca|al(?:dı|sın|acak|ır)/.test(c.kucuk) || /kalan|geri|onun|bunun|bunların/.test(c.kucuk)) continue
    const t = k.reduce((x, b) => x + KESIR.find(([ad]) => ad === b.g.k)[1], 0)
    if (Math.abs(t - 1) < 0.02) continue
    yield {
      bas: k[0].bas, son: k.at(-1).son, baslik: `Parçalar bütünden ${t > 1 ? 'fazla' : 'az'} ediyor`,
      neden: `${k.map((b) => b.g.k).join(' + ')} = %${bicim(Math.round(t * 100))}. Bir bütünün parçaları 100 etmeli.`,
    }
  }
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

export function* paraToplami({ satirlar, cumleler }) {
  // Tek cümlede: "Kira 10.000, fatura 2.000, market 5.000 lira, toplam 18.000 lira."
  for (const [i, tek] of cumleler.entries()) {
    // "… taksi 100 TL. Toplam 500 TL." Kalemler bir önceki cümlede olabilir.
    const o = cumleler[i - 1]
    const c = o && /^\s*toplam/.test(tek.kucuk) && tek.bas - o.son < 1 ? { bas: o.bas, kucuk: `${o.kucuk.replace(/\.$/, ',')}${tek.kucuk}` } : tek
    const t = [...bul(`${BAS}(?:toplam(?:da|ı)?|hepsi|toplamda)\\s${PARA}`, c.kucuk, c.bas)]
    if (t.length !== 1 || /indirim|kdv|iade|kapora|kişi|adet|tane|taksit|ay(?:lık|da)|gün(?:lük|de)/.test(c.kucuk)) continue
    const parcalar = c.kucuk.slice(0, t[0].bas - c.bas).split(/,(?!\d)|\sve\s|;|:/).map((x) => x.trim()).filter(Boolean)
    const k = parcalar.map((x) => new RegExp(`^(?:[${HARF}]+\\s?'?){1,3}\\s(\\d+(?:[.,]\\d+)*)\\s?(?:tl|₺|lira|euro|€|dolar|\\$)?$`).exec(x)).filter(Boolean).map((m) => sayiOku(m[1]))
    if (k.length < 2 || k.length !== parcalar.filter((x) => /\d/.test(x)).length) continue
    const top = Math.round(k.reduce((a, b) => a + b, 0) * 100) / 100, yazan = sayiOku(t[0].g.t)
    if (top !== yazan) yield {
      bas: t[0].bas, son: t[0].son, baslik: `Toplam ${bicim(yazan)} değil, ${bicim(top)}`,
      neden: `${k.map(bicim).join(' + ')} = ${bicim(top)}. Ya bir kalem ya da toplam yanlış.`,
      duzeltme: { bas: t[0].yer('t')[0], son: t[0].yer('t')[1], yeni: bicim(top) },
    }
  }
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
  const basBit = `${BAS}${S(1)}'?[${HARF}]*\\s(?:[${HARF}]+\\s)?(?:başl|açıl)[${HARF}]*[,;]?\\s(?:(?:ve|saat)\\s)?${S(2)}'?[${HARF}]*\\s(?:[${HARF}]+\\s)?(?:bit|kapan)`
  for (const c of cumleler) {
    const a = [...bul(kalip, c.kucuk, c.bas), ...bul(basBit, c.kucuk, c.bas)]
    const u = [...bul(`${BAS}(?<n>${SAYI})(?<b>\\sbuçuk)?\\s(?<br>saat|dakika)(?:lik|lık|\\ssür[${HARF}]*|${SON})`, c.kucuk, c.bas)]
    if (a.length !== 1 || u.length !== 1 || /mola|ara ver|önce|sonra|her/.test(c.kucuk)) continue
    // "2 saat otopark ücretsiz" aralığın süresi değildir.
    const ardi = c.kucuk.slice(u[0].son - c.bas)
    if (!/sür|toplam|yani|eder|boyunca|günde/.test(c.kucuk) && !/l[ıi]k$/.test(u[0].m[0]) && !/^\s*(?:[.,!?)]|$)/.test(ardi)) continue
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
    const b = [...bul(`${BAS}(?<x>${N})\\s?(?:tl|lira|₺)?'?(?:y?d[ıiuü]|iken|yken)${SON},?\\s(?:(?:şimdi|bugün|artık)\\s)?(?<y>${N})\\s?(?:tl|lira|₺)?\\s?(?:oldu|olmuş|lira)${SON}`, c.kucuk, c.bas), ...bul(`(?<y1>%\\s?)?${BAS}(?<x>${N})\\s?(?<kat>bin|milyon|milyar)?\\s?(?:tl|lira|₺)?'?[dt][ae]n\\s(?<y2>%\\s?)?(?<y>${N})\\s?(?<kat2>bin|milyon|milyar)?\\s?(?:tl|lira|₺)?'?y?[ae]${SON}`, c.kucuk, c.bas)][0]
    if (!b || !/art|yüksel|çık|düş|azal|geril|zam|in(?:di|dir)/.test(c.kucuk)) continue
    if (b.g.kat !== b.g.kat2) continue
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
