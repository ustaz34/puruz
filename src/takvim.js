import { BAS, SON } from './dil.js'

export const GUNLER = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi']
export const AYLAR = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık']
export const GUN = '(?:pazartesi|çarşamba|perşembe|cumartesi|pazar|salı|cuma)'
// Türkçede özel ada gelen ek kesmeyle ayrılır, gündelik yazımda ayrılmaz.
export const GUN_EKI = "(?:'?(?:y?[ıiuü]|n[ıiuü]n|y?[ae]|s[ıi]|[dt][ae]n?|ler[ie]?|lar[ıa]?)|\\sgünü(?:ne|nden|nde)?)?"
export const TARIH =
  `${BAS}(?<gun>\\d{1,2})\\s+(?<ay>${AYLAR.join('|')})(?:'?[ıiuüaedtn]{1,4}${SON}|${SON})(?:\\s+(?<yil>(?:19|20)\\d\\d)${SON})?`

const ekle = (t, g) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + g)
export const aydakiGun = (yil, ay) => new Date(yil, ay + 1, 0).getDate()
export const buyuk = (s) => s.replace(/^./, (c) => (c === 'i' ? 'İ' : c === 'ı' ? 'I' : c.toUpperCase()))

/** Bugünden sonraki (bugün hariç) ilk şu gün. */
export function sonraki(bugun, gun) {
  return ekle(bugun, (gun - bugun.getDay() + 7) % 7 || 7)
}
export const gunSonra = ekle
export const tarihYaz = (t) => `${t.getDate()} ${buyuk(AYLAR[t.getMonth()])} ${buyuk(GUNLER[t.getDay()])}`

/** Yılı yazılmamış tarih için en yakın geçmiş ve gelecek yılı verir. */
export function olasiYillar(bugun, ay, gun, yil) {
  if (yil) return [Number(yil)]
  const b = bugun.getFullYear()
  const buYil = new Date(b, ay, gun)
  const bas = new Date(b, bugun.getMonth(), bugun.getDate())
  return buYil >= bas ? [b, b - 1] : [b + 1, b]
}
