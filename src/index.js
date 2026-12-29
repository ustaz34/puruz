import { oku } from './metin.js'
import { buyuk } from './takvim.js'
import * as celiski from './kurallar/celiski.js'
import * as cift from './kurallar/cift-anlam.js'
import * as adim from './kurallar/adim.js'

/** Kural kimliği → [tür, işlev]. Yeni kural eklemek için buraya bir satır yeter. */
export const KURALLAR = {
  'gun-tarih': ['celiski', celiski.gunTarih],
  'olmayan-tarih': ['celiski', celiski.olmayanTarih],
  sayim: ['celiski', celiski.sayimTutmuyor],
  'pay-toplami': ['celiski', celiski.payToplami],
  'para-toplami': ['celiski', celiski.paraToplami],
  'saat-araligi': ['celiski', celiski.saatAraligi],
  'degisim-orani': ['celiski', celiski.degisimOrani],
  'gece-yarisi': ['cift-anlam', cift.geceYarisi],
  onumuzdeki: ['cift-anlam', cift.onumuzdeki],
  'hafta-sonu': ['cift-anlam', cift.haftaSonu],
  'son-gun': ['cift-anlam', cift.sonGun],
  'ileri-almak': ['cift-anlam', cift.ileriAlmak],
  'belirsiz-saat': ['cift-anlam', cift.belirsizSaat],
  'ust-uste-indirim': ['cift-anlam', cift.ustUsteIndirim],
  kullanilmayan: ['adim', adim.kullanilmayan],
  'gec-isitma': ['adim', adim.gecIsitma],
  'toplam-sure': ['adim', adim.toplamSure],
  'olmayan-adim': ['adim', adim.olmayanAdim],
  'kalani-yok': ['adim', adim.kalaniYok],
}
export const TURLER = { celiski: 'Çelişki', 'cift-anlam': 'Çift anlam', adim: 'Kopuk adım' }

/**
 * Metni denetler.
 * @param {string} metin
 * @param {{bugun?: Date, kapali?: string[]}} [secenek] `bugun` göreli tarihlerin dayanağıdır.
 */
export function denetle(metin, { bugun = new Date(), kapali = [] } = {}) {
  metin = metin.replace(/\r\n?/g, '\n').normalize('NFC')
  const belge = oku(metin)
  const bulgular = []
  for (const [kural, [tur, calistir]] of Object.entries(KURALLAR)) {
    if (kapali.includes(kural)) continue
    for (const b of calistir(belge, { bugun })) {
      const d = b.duzeltme
      // Cümle başındaki büyük harfi koru, cümle içindeki sayıyı büyütme.
      if (d && /^\p{Lu}/u.test(metin.slice(d.bas, d.son))) d.yeni = buyuk(d.yeni)
      const once = metin.slice(0, b.bas).split('\n')
      bulgular.push({ kural, tur, duzey: 'uyari', ...b, baslik: buyuk(b.baslik), metin: metin.slice(b.bas, b.son), satir: once.length, sutun: once.at(-1).length + 1 })
    }
  }
  return bulgular.sort((a, b) => a.bas - b.bas || a.son - b.son)
}

/** Tek bir bulgunun düzeltmesini uygular. */
export const duzelt = (metin, { duzeltme: d }) => (d ? metin.slice(0, d.bas) + d.yeni + metin.slice(d.son) : metin)
