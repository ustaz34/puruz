import { denetle, duzelt, TURLER } from './src/index.js'
import { GUNLER, AYLAR, buyuk } from './src/takvim.js'

const $ = (id) => document.getElementById(id)
const el = (ad, ozellik = {}, ...cocuk) => {
  const e = Object.assign(document.createElement(ad), ozellik)
  e.append(...cocuk)
  return e
}

// Örnekteki yanlış gün, sayfa hangi tarihte açılırsa açılsın yanlış kalsın.
const t = new Date()
t.setDate(t.getDate() + 16)
// Aynı tarihin günü yıldan yıla 1 ya da 2 kayar; 4 gün kaydırmak hiçbir yılı tutturmaz.
const yanlisGun = `${t.getDate()} ${buyuk(AYLAR[t.getMonth()])} ${buyuk(GUNLER[(t.getDay() + 4) % 7])}`

const ORNEKLER = {
  bos: '',
  mesaj: `Selam Ece, taşınma planını netleştirdim. Sözleşmeyi ${yanlisGun} imzalıyoruz. Anahtarı cuma gece 12’de teslim alacağız.

Erken çıkmamızın üç nedeni var:
- kira zammı
- işe uzaklık
- rutubet
- bozuk asansör

Masrafı bölüşüyoruz: Ece %40, Mert %35, ben %30.`,
  tarif: `Limonlu kek, 40 dakikada hazır!

Malzemeler:
- 3 yumurta
- 1 su bardağı şeker
- 1 çay bardağı süt
- 2 su bardağı un
- 1 paket kabartma tozu
- 1 limon

Yapılışı:
1. Yumurtaları şekerle 5 dakika çırpın.
2. Sütü ve unu ekleyip karıştırın.
3. Limonun kabuğunu rendeleyip hamura katın.
4. Kalan şekeri üzerine serpin.
5. Önceden ısıtılmış fırında 45 dakika pişirin.`,
  rapor: `Abonelik yenileme oranı %20'den %25'e çıktı, yani %5 arttı.

Ekip toplantısı iki saat ileri alındı. Toplantı 14.00-15.30 arası, toplam 2 saat sürecek.

Barındırma 1.200 TL
Reklam 500 TL
Yazılım 850 TL
Toplam 2.450 TL

Yorumlarınızı hafta sonuna kadar yazın. Kampanyada %50 + %20 indirim sürüyor.`,
}

const kayit = {
  oku() { try { return JSON.parse(localStorage.getItem('puruz')) } catch { return null } },
  yaz(d) { try { localStorage.setItem('puruz', JSON.stringify(d)) } catch { /* depolama kapalıysa taslak tutulmaz */ } },
}

let ornek = 'mesaj', bulgular = [], secili = -1, onceki = null
const kutu = $('metin')

function ciz() {
  const metin = kutu.value
  // Üst üste binen bulgular için metni sınır noktalarından böl.
  const sinir = [...new Set([0, metin.length, ...bulgular.flatMap((b) => [b.bas, b.son])])].sort((a, b) => a - b)
  $('ayna').replaceChildren(...sinir.slice(0, -1).map((bas, i) => {
    const parca = metin.slice(bas, sinir[i + 1])
    const icinde = bulgular.filter((b) => b.bas <= bas && b.son >= sinir[i + 1])
    if (!icinde.length) return parca
    return el('mark', { className: `${icinde.at(-1).tur}${icinde.includes(bulgular[secili]) ? ' sec' : ''}`, textContent: parca })
  }), '\n')
  $('sayi').textContent = !metin.trim() ? 'Metin bekleniyor' : bulgular.length ? `${bulgular.length} pürüz bulundu` : 'Pürüz bulunmadı'
  $('bulgular').replaceChildren(...bulgular.map(kart))
  $('geri').hidden = onceki === null
  for (const b of $('ornekler').children) b.ariaPressed = String(b.dataset.o === ornek)
}

function kart(b, i) {
  const acik = i === secili
  const bas = el('button', { className: 'bas', id: `b${i}`, onclick: () => { secili = acik ? -1 : i; ciz(); $(`b${i}`).focus() } },
    el('small', { textContent: `${TURLER[b.tur]}, ${b.satir}. satır` }), el('b', { textContent: b.baslik }))
  bas.ariaExpanded = String(acik)
  const k = el('div', { className: `bulgu${acik ? ' sec' : ''}` }, bas)
  if (acik) {
    const ic = el('div', { className: 'ic' }, el('div', { textContent: b.neden }))
    if (b.yorumlar) ic.append(el('ul', {}, ...b.yorumlar.map((y) => el('li', { textContent: y }))))
    if (b.oneri) ic.append(el('div', { className: 'oneri', textContent: b.oneri }))
    if (b.duzeltme) ic.append(el('button', { className: 'duzelt', textContent: `“${b.duzeltme.yeni}” yap`, onclick: () => {
      onceki = kutu.value
      kutu.value = duzelt(kutu.value, b)
      yenile()
      $('geri').focus()
    } }))
    k.append(ic)
  }
  return k
}

function yenile(sec = -1) {
  // textarea satır sonlarını \n yapar; NFC de uygulanınca konumlar denetleyiciyle aynı olur.
  const duz = kutu.value.normalize('NFC')
  if (duz !== kutu.value) kutu.value = duz
  bulgular = denetle(duz)
  secili = Math.min(sec, bulgular.length - 1)
  kayit.yaz({ ornek, metin: duz })
  ciz()
}

let bekle
kutu.addEventListener('input', (e) => {
  ornek = null
  onceki = null
  // Aynayı hemen güncelle ki satırlar kaymasın, denetimi yazma durunca yap.
  bulgular = []
  secili = -1
  $('ayna').textContent = `${kutu.value}\n`
  clearTimeout(bekle)
  if (!e.isComposing) bekle = setTimeout(yenile, 250)
})
kutu.addEventListener('compositionend', () => { clearTimeout(bekle); bekle = setTimeout(yenile, 250) })
kutu.addEventListener('click', () => {
  const k = kutu.selectionStart
  if (k !== kutu.selectionEnd) return
  const i = bulgular.findIndex((b) => b.bas <= k && k <= b.son)
  if (i >= 0 && i !== secili) { secili = i; ciz() }
})
$('ornekler').addEventListener('click', (e) => {
  const o = e.target.dataset.o
  if (!o) return
  clearTimeout(bekle)
  // Kullanıcının kendi yazdığı metin bir örneğe basınca kaybolmasın.
  onceki = ornek === null && kutu.value.trim() ? kutu.value : null
  ornek = o
  kutu.value = ORNEKLER[o]
  yenile(1)
  if (o === 'bos') kutu.focus()
})
$('geri').addEventListener('click', () => { kutu.value = onceki; onceki = null; ornek = null; yenile(); kutu.focus({ preventScroll: true }) })
$('kopya').addEventListener('click', async (e) => {
  const d = e.currentTarget
  try { await navigator.clipboard.writeText(kutu.value); d.textContent = 'Kopyalandı' } catch { kutu.select(); d.textContent = 'Seçildi, şimdi kopyala' }
  setTimeout(() => { d.textContent = 'Metni kopyala' }, 1800)
})

const k = kayit.oku()
if (k && k.ornek === null && typeof k.metin === 'string') { ornek = null; kutu.value = k.metin; yenile() } else {
  ornek = k?.ornek in ORNEKLER ? k.ornek : 'mesaj'
  kutu.value = ORNEKLER[ornek]
  yenile(1)
}
