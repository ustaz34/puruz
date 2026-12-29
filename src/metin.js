// Metni kuralların işine yarayan parçalara ayırır. Bütün konumlar özgün metne göredir.
import { kucult } from './dil.js'

const MADDE = /^(\s*)([-*•–]|\d{1,2}[.)])\s+(.+)$/

export function oku(ham) {
  const kucuk = kucult(ham)
  const satirlar = []
  let konum = 0
  for (const s of ham.split('\n')) {
    const m = MADDE.exec(s)
    const bas = konum + (m ? s.length - m[3].length : 0)
    satirlar.push({
      no: satirlar.length, bas, son: konum + s.length, ham: m ? m[3] : s,
      kucuk: kucuk.slice(bas, konum + s.length), bos: !s.trim(),
      madde: !!m, sirali: !!m && /\d/.test(m[2]), numara: m ? parseInt(m[2], 10) : NaN, girinti: m ? m[1].length : 0,
    })
    konum += s.length + 1
  }
  return { ham, kucuk, satirlar, listeler: listeler(satirlar), cumleler: cumleler(ham, kucuk) }
}

function listeler(satirlar) {
  const hepsi = []
  let acik = null
  for (const s of satirlar) {
    if (s.madde) {
      if (!acik || (s.sirali !== acik.sirali && s.girinti === acik.girinti)) {
        acik = { sirali: s.sirali, girinti: s.girinti, maddeler: [], onceki: oncekiDolu(satirlar, s.no) }
        hepsi.push(acik)
      }
      // Alt maddeler sayıma girmez.
      if (s.girinti <= acik.girinti) acik.maddeler.push(s)
    } else if (!s.bos) acik = null
  }
  return hepsi
}

const oncekiDolu = (satirlar, no) => {
  for (let i = no - 1; i >= 0; i--) if (!satirlar[i].bos) return satirlar[i]
  return null
}

function cumleler(ham, kucuk) {
  const c = []
  // Nokta; "14.00", "1.200" ve "3. adım" içinde cümle bitirmez.
  const re = /[^\n]+?(?:(?<!\d)[.!?…]+(?=\s|$)|(?<=\d)[!?…]+(?=\s|$)|(?=\n|$)|(?<=\d)\.(?=\s+[A-ZÇĞİÖŞÜ]|$))/g
  for (const m of ham.matchAll(re)) if (m[0].trim()) c.push({ bas: m.index, son: m.index + m[0].length, kucuk: kucuk.slice(m.index, m.index + m[0].length) })
  return c
}

/** Kalıbı metinde arar; adlandırılmış grupların konumunu da verir. */
export function* bul(kalip, metin, kayma = 0) {
  for (const m of metin.matchAll(new RegExp(kalip, 'gd'))) {
    yield { m, g: m.groups ?? {}, bas: m.index + kayma, son: m.index + m[0].length + kayma,
      yer: (ad) => m.indices.groups[ad].map((x) => x + kayma) }
  }
}

