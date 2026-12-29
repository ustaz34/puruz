// Türkçeye özgü yardımcılar: harf küçültme, sayı okuma, ek tanıma.

/** Uzunluğu değiştirmeden küçültür; böylece konumlar özgün metinle aynı kalır. */
export const kucult = (s) =>
  s.replace(/I/g, 'ı').replace(/İ/g, 'i').replace(/[A-ZÇĞÖŞÜÂÎÛ]/g, (c) => c.toLowerCase())
    .replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u').replace(/[’‘]/g, "'")

export const HARF = 'a-zçğıöşü'
/** JavaScript'in \b'si Türkçe harfleri tanımaz; yerine bunlar kullanılır. */
export const BAS = `(?<![${HARF}0-9])`
export const SON = `(?![${HARF}0-9])`

const BIRLER = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz']
const ONLAR = { on: 10, yirmi: 20, otuz: 30, kırk: 40, elli: 50, altmış: 60, yetmiş: 70, seksen: 80, doksan: 90 }

export const SAYI_SOZU =
  `(?:(?:${Object.keys(ONLAR).join('|')})(?:\\s(?:${BIRLER.slice(1).join('|')}))?|${BIRLER.slice(1).join('|')})`
export const SAYI = `(?:\\d+(?:[.,]\\d+)*|${SAYI_SOZU})`

/** "yirmi beş", "1.250,50", "2,5" gibi yazımları sayıya çevirir. */
export function sayiOku(s) {
  s = s.trim()
  if (/^\d/.test(s)) {
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) return Number(s.replace(/\./g, '').replace(',', '.'))
    return Number(s.replace(',', '.'))
  }
  let t = 0
  for (const p of s.split(/\s+/)) {
    if (p in ONLAR) t += ONLAR[p]
    else if (BIRLER.includes(p)) t += BIRLER.indexOf(p)
    else return NaN
  }
  return t
}

export function sayiYaz(n) {
  if (!Number.isInteger(n) || n < 1 || n > 99) return String(n)
  const on = Object.keys(ONLAR).find((k) => ONLAR[k] === n - (n % 10))
  return [on, n % 10 ? BIRLER[n % 10] : ''].filter(Boolean).join(' ')
}

export const bicim = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 })

// Ad çekim ekleri: çoğul + iyelik + hâl. "un" → "unu, unla" olur ama "unutma" olmaz.
const EK =
  '(?:l[ae]r)?(?:[ıiuü]m[ıiuü]z|[ıiuü]n[ıiuü]z|[ıiuü]m|s?[ıiuü])?' +
  "(?:n?[ıiuü]n|[yn]?[ıiuü]|[yn]?[ae]|n?[dt][ae]n?|y?l[ae]|n?c[ae]|l[ıiuü])?(?:ki)?"
const YUMUSAMA = { p: 'b', ç: 'c', t: 'd', k: 'ğ' }

/** Bir adın çekimli hâllerini bulan kalıp. Son sözcük çekilir, öncekiler aynen aranır. */
export function cekimli(ad) {
  const k = kucult(ad).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
  const son = k.at(-1)
  const govde = YUMUSAMA[son] ? `${k.slice(0, -1)}[${son}${YUMUSAMA[son]}]` : k
  return `${BAS}${govde}'?${EK}${SON}`
}
