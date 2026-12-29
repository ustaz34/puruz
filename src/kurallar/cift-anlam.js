// Çift anlam: iki kişi aynı cümleyi farklı yorumlayabilir. Her bulgu iki yorumu da gösterir.
import { BAS, SON, SAYI, HARF, bicim } from '../dil.js'
import { bul } from '../metin.js'
import { GUNLER, GUN, GUN_EKI, TARIH, sonraki, gunSonra, tarihYaz, buyuk } from '../takvim.js'

export function* geceYarisi({ kucuk }, { bugun }) {
  const kalip = `${BAS}(?:(?<ad>${GUN})${GUN_EKI}(?:\\s?akşamı)?|ayın\\s(?<no>\\d{1,2})(?:'?[${HARF}]{1,4})?|${TARIH})\\s(?:gece(?:si)?\\s(?:saat\\s)?(?:12(?![.:]?[1-9])(?:[.:]00)?|on\\siki|00[.:]00)|gece\\syarısı)(?:'?[${HARF}]{1,3})?${SON}`
  for (const b of bul(kalip, kucuk)) {
    if (!b.g.ad) {
      const no = Number(b.g.no ?? b.g.gun), gun = b.g.no ? `ayın ${no}. günü` : `${no} ${buyuk(b.g.ay)}`
      yield {
        bas: b.bas, son: b.son, baslik: 'Günün başı mı, sonu mu?', neden: 'Gece yarısı iki günün sınırıdır; "gece 12" hangi günün başı, hangisinin sonu belli değil.',
        yorumlar: [`${gun} başlarken (00.00)`, `${gun} biterken (24.00)`], oneri: 'Bitişi 23.59 diye yaz.',
      }
      continue
    }
    const g = GUNLER.indexOf(b.g.ad), t = sonraki(bugun, g), y = gunSonra(t, 1)
    yield {
      bas: b.bas, son: b.son, baslik: `${buyuk(b.g.ad)} gecesinin hangi ucu?`,
      neden: 'Gece yarısı iki günün sınırıdır; "gece 12" hangi günün başı, hangisinin sonu belli değil.',
      yorumlar: [`${GUNLER[(g + 6) % 7]} gününü ${b.g.ad} gününe bağlayan gece: ${tarihYaz(t)} 00.00`, `${b.g.ad} gününü ${GUNLER[(g + 1) % 7]} gününe bağlayan gece: ${tarihYaz(y)} 00.00`],
      oneri: `"${tarihYaz(gunSonra(t, -1))} 23.59" ya da "${tarihYaz(t)} 23.59" gibi açık yaz.`,
    }
  }
}

export function* onumuzdeki({ kucuk }, { bugun }) {
  for (const b of bul(`${BAS}(?<k>önümüzdeki|gelecek)\\s(?<ad>${GUN})${GUN_EKI}${SON}`, kucuk)) {
    const t = sonraki(bugun, GUNLER.indexOf(b.g.ad))
    yield {
      bas: b.bas, son: b.son, baslik: `Hangi ${b.g.ad}?`,
      neden: `Kimi "${b.g.k} ${b.g.ad}" deyince ilk gelen günü, kimi gelecek haftayı anlar.`,
      yorumlar: [tarihYaz(t), tarihYaz(gunSonra(t, 7))], oneri: 'Tarihi de yaz.',
    }
  }
}

export function* haftaSonu({ kucuk }, { bugun }) {
  for (const b of bul(`${BAS}hafta\\s?sonuna\\s(?:kadar|dek)${SON}`, kucuk)) {
    const cuma = bugun.getDay() === 5 ? bugun : sonraki(bugun, 5)
    yield {
      bas: b.bas, son: b.son, baslik: 'Son gün cuma mı, pazar mı?',
      neden: 'Hafta sonu gelmeden bitmesi de, hafta sonu da dahil olması da anlaşılır.',
      yorumlar: [`${tarihYaz(cuma)} akşamı`, `${tarihYaz(gunSonra(cuma, 2))} gecesi`], oneri: 'Son günü adıyla yaz.',
    }
  }
}

export function* sonGun({ kucuk }) {
  const kalip = `(?:${BAS}(?<ad>${GUN})(?:'?y?[ae]|\\sgününe)|ayın\\s(?<no>\\d{1,2})'?[sy]?[ıiuü]?n?[ae]|${TARIH})\\s(?<k>kadar|dek)${SON}(?!\\s(?:olan|geçen))`
  for (const b of bul(kalip, kucuk)) {
    // "Dahil", "akşamına", "mesai bitimi" zaten sınırı söylüyorsa sorun yok.
    if (/^\s*\(?(dahil|hariç)|^\s*\d/.test(kucuk.slice(b.son)) || /dahil|hariç/.test(kucuk.slice(b.bas, b.son + 25))) continue
    // Sayısız "14 Ocak'a kadar" gibi tarihlerde yönelme eki şart.
    if (b.g.ay && !/'?y?[ae]\s(kadar|dek)$/.test(kucuk.slice(b.bas, b.son))) continue
    const ad = b.g.no ? `ayın ${b.g.no}. günü` : b.g.ad ?? `${b.g.gun} ${buyuk(b.g.ay)}`
    yield {
      duzey: 'bilgi', bas: b.bas, son: b.son, baslik: 'O gün dahil mi?',
      neden: '"Kadar" sınır gününün içeride mi dışarıda mı olduğunu söylemez.',
      yorumlar: [`${ad} bitene kadar vakit var`, `${ad} başlamadan bitmeli`], oneri: '"… günü 18.00\'e kadar" gibi saat ekle.',
    }
  }
}

export function* ileriAlmak({ kucuk }) {
  const fiil = '(?:al(?:dık|dı|dım|dılar|alım|ıyoruz|ıyorum|ındı|ınacak|acağız|acağım|abilir|ır|mak|sak|ın|ınız)?|çek(?:tik|ti|tim|elim|iyoruz|ildi|ilecek|eceğiz|er|mek|sek)?)'
  for (const b of bul(`${BAS}(?<n>(?:${SAYI}|yarım)(?:\\sbuçuk)?\\s(?:dakika|saat|gün|hafta|ay))\\sileri(?:ye)?\\s${fiil}[${HARF}]{0,6}${SON}`, kucuk)) {
    yield {
      bas: b.bas, son: b.son, baslik: 'Ertelendi mi, erkene mi çekildi?',
      neden: '"İleri almak" kimine göre sonraki bir vakte ertelemek, kimine göre öne çekmektir.',
      yorumlar: [`${b.g.n} geç olacak`, `${b.g.n} erken olacak`], oneri: '"Ertelendi" ya da "erkene alındı" yaz, yeni saati de ekle.',
    }
  }
}

export function* belirsizSaat({ cumleler }) {
  for (const c of cumleler) {
    if (/sabah|akşam|öğle|gece|ikindi|mesai|\d[.:]\d\d|önce|sonra|kahvaltı|yemeğ/.test(c.kucuk)) continue
    if (!/buluş|görüş|ara|gel|toplan|başla|uğra|çık|al|ol|teslim|hazır/.test(c.kucuk)) continue
    for (const b of bul(`${BAS}(?:saat\\s|(?:bugün|yarın|${GUN}(?:\\sgünü)?)\\s)(?<n>[5-9]|beş|altı|yedi|sekiz|dokuz)(?:'?\\s?(?:y?[dt][ae]|y?[ae]|s?[ıi]?nd[ae])|\\s(?:gibi|civarı))${SON}`, c.kucuk, c.bas)) {
      yield {
        duzey: 'bilgi', bas: b.bas, son: b.son, baslik: 'Sabah mı, akşam mı?',
        neden: 'Cümlede günün hangi yarısı olduğunu söyleyen bir ipucu yok.',
        yorumlar: ['sabah', 'akşam'], oneri: 'Saati 24 saatlik düzende yaz: 07.00 ya da 19.00 gibi.',
      }
    }
  }
}

export function* ustUsteIndirim({ kucuk }) {
  for (const b of bul('%\\s?(?<a>\\d{1,2})\\s?(?:\\+|(?:indirime?\\s)?(?:üzerine|üstüne|artı|ve)\\s(?:sepette\\s)?(?:ek\\s)?)\\s?%\\s?(?<b>\\d{1,2})\\s(?:ek\\s)?indirim', kucuk)) {
    const x = +b.g.a, y = +b.g.b, art = 100 - ((100 - x) * (100 - y)) / 100
    yield {
      bas: b.bas, son: b.son, baslik: `Toplam indirim %${x + y} de olabilir, %${bicim(art)} de`,
      neden: 'İkinci indirim ilk fiyata mı, indirimli fiyata mı uygulanacak belli değil.',
      yorumlar: [`İkisi de ilk fiyattan: 100 TL → ${bicim(100 - x - y)} TL`, `Art arda: 100 TL → ${bicim(100 - art)} TL`], oneri: 'Ödenecek son fiyatı yaz.',
    }
  }
}
