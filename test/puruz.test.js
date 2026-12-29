import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { denetle, duzelt, KURALLAR } from '../src/index.js'
import { cekimli, sayiOku } from '../src/dil.js'
import { malzemeAdi } from '../src/kurallar/adim.js'

const bugun = new Date(2026, 11, 29) // salı
const kurallar = (m) => denetle(m, { bugun }).map((b) => b.kural)
const tarif = (malzeme, adimlar, giris = '') =>
  `${giris}\nMalzemeler:\n${malzeme.map((m) => `- ${m}`).join('\n')}\n\nYapılışı:\n${adimlar.map((a, i) => `${i + 1}. ${a}`).join('\n')}`

// Her kural için: yakalaması gereken ve susması gereken metinler.
const ORNEK = {
  'gun-tarih': {
    yakala: ['Salı günü (14 Ocak)', '14.01.2027 Salı', 'Salı, 14 Ocak 2027', '14 Ocak Salı buluşalım.', "12 Mart 2024 Cuma günü", '14 OCAK SALI'],
    sus: ['14.01.2027 Perşembe', 'Perşembe (14 Ocak)', '13 Ocak Çarşamba, 14 Ocak Perşembe', '14 Ocak Perşembe', '12 Mart 2024 Salı', '29 Aralık salı', '14 Ocak pazarlaması'],
  },
  'olmayan-tarih': { yakala: ['31 Kasım', "29 Şubat 2027'de", '31 Haziran’a dek'], sus: ['29 Şubat', '29 Şubat 2028', '31 Aralık', '45 martı kuşu', '40 kasımpatı'] },
  sayim: {
    yakala: ['Üç şey söyleyeceğim. Birincisi sabır, ikincisi emek.', 'Beş arkadaş gidiyoruz: Ali, Can, Ece ve Naz.', 'Üç nedeni var:\n- a\n- b', 'İki önemli kural var: sabır, saygı ve özen.', '4 madde var:\n1. a\n2. b\n3. c'],
    sus: ["İki konu var: A ve B'nin durumu, C'nin takvimi.", 'Üç şey var. Birincisi sabır, ikincisi emek, üçüncüsü şans.', 'İki seçenek var: tren ya da uçak.', 'Üç nedeni var:\n- a\n- b\n- c', 'En az iki neden var:\n- a\n- b\n- c', 'İki kural var: sabır ve saygı.', 'İki neden var:\n- a\n  - ayrıntı\n- b', '3 kişi geldi. Alınacaklar:\n- süt\n- un'],
  },
  'pay-toplami': {
    yakala: ['Yarısını ben, üçte birini sen, çeyreğini Can ödesin.', 'Bütçeyi böldük: kira %50, yemek %30, yol %30.', 'Dağılım:\n- A %50\n- B %20\n- C %20'],
    sus: ['Nüfusun yarısı kadın, üçte biri çocuk, çeyreği yaşlı.', 'Yarısını ben, çeyreğini sen, çeyreğini Can ödesin.', 'Ece %40, Mert %35, ben %25.', 'A %33, B %33, C %33 aldı.', 'Satış %10, kâr %20, ciro %30 arttı.', "Dolulukta %80'i, %98'i ve %89'u gördük."],
  },
  'para-toplami': { yakala: ['Bilet 150 TL, yemek 200 TL, taksi 100 TL. Toplam 500 TL harcadık.', 'Kira 10.000, fatura 2.000, market 5.000 lira, toplam 18.000 lira.', 'Kira 100 TL\nSu 50,5 TL\nToplam 160 TL'], sus: ['Kira 10.000, fatura 2.000 lira, toplam 12.000 lira.', 'Ayda 100 lira, 12 ay boyunca, toplam 1.200 lira.', 'Kira 100 TL\nSu 50,5 TL\nToplam 150,5 TL', 'Kira 1.000 TL\nToplam 5 TL', 'A 100 TL\nB 50 TL\nKDV 30 TL\nToplam 180 TL'] },
  'saat-araligi': { yakala: ["Film 20.00'de başlıyor, 22.30'da bitiyor, yani 2 saat.", '14.00-15.30 arası 2 saat sürecek.'], sus: ['Mağaza 10.00-22.00 arası açık, 2 saat otopark ücretsiz.', '14.00-15.30 arası bir buçuk saat sürecek.', '22.00-01.00 arası 3 saat sürecek.', '9.00-17.00 arası, 1 saat mola var.'] },
  'degisim-orani': {
    yakala: ['Nüfus 200 binden 300 bine çıktı, yüzde 40 arttı.', 'Fiyat 100 liraydı, 150 oldu, yüzde 30 zam gelmiş.', "%20'den %25'e çıktı, %5 arttı.", "400 TL'den 500 TL'ye çıktı, %20 arttı."],
    sus: ["400 TL'den 500 TL'ye çıktı, %25 arttı.", "%20'den %25'e çıktı, 5 puan arttı.", "300'den 400'e çıktı, %33 arttı."],
  },
  'gece-yarisi': { yakala: ["ayın 15'i gece 12'de", 'Cuma akşamı gece yarısı', "cuma gece 12'de", 'Salı gecesi saat 12’de', 'pazar gece yarısı'], sus: ['cuma gece 11’de', 'cuma gece 12.30’da', 'gece 12’de'] },
  onumuzdeki: { yakala: ['önümüzdeki cuma günü', 'gelecek salıya'], sus: ['bu cuma', 'haftaya cuma', 'önümüzdeki pazarlama toplantısı'] },
  'hafta-sonu': { yakala: ['hafta sonuna kadar'], sus: ['hafta sonu', 'cuma akşamına kadar'] },
  'son-gun': { yakala: ["ayın 15'ine kadar", 'cumaya kadar bitir', "14 Ocak'a kadar", '15 Marta kadar'], sus: ['cumaya kadar (cuma dahil)', 'cuma günü 18.00’e kadar', 'cuma kadar güzel', 'ne kadar'] },
  'ileri-almak': { yakala: ['Toplantıyı iki saat ileri aldık.', 'yarım saat ileri çekelim'], sus: ['Toplantıyı iki saat erteledik.', 'iki adım ileri attı', 'iki saat ilerledik'] },
  'belirsiz-saat': { yakala: ["Saat 7'de buluşalım.", 'Yarın 7 gibi buluşalım.'], sus: ["Akşam saat 7'de buluşalım.", "Saat 19'da buluşalım.", "Saat 3'te buluşalım.", '7 kişi buluştuk.'] },
  'ust-uste-indirim': { yakala: ['%50 + %20 indirim'], sus: ['%50 indirim', '%20 ve üzeri indirim'] },
  kullanilmayan: {
    yakala: ['Malzemeler\n2 yumurta\n1 bardak süt\n\nYapılışı\nYumurtayı çırpın. Pişirin.', tarif(['2 su bardağı un', '1 yumurta'], ['Yumurtayı kırın, sakın unutmayın.', 'Pişirin.'])],
    sus: [
      'Malzemeler\n2 yumurta\n1 bardak un\n\nYapılışı\nYumurtayı ve unu çırpın. Pişirin.',
      tarif(['2 su bardağı un', '1 çay bardağı süt', '3 adet patlıcan', '1 yemek kaşığı ayçiçek yağı'], ['Unla sütü karıştırın.', 'Patlıcanları yağda kızartın.']),
      tarif(['un', 'tuz'], ['Tüm malzemeleri karıştırın.', 'Pişirin.']),
      tarif(['1 baş ekmek', 'tuz ve karabiber'], ['Ekmeği dilimleyin.', 'Tuzu, karabiberi serpin.']),
    ],
  },
  'gec-isitma': {
    yakala: [tarif(['un'], ['Unu yoğurun.', 'Önceden ısıtılmış fırında pişirin.']), tarif(['un'], ['Unu yoğurun.', 'Fırını 180 dereceye ısıtın.', 'Fırına verip pişirin.'])],
    sus: [tarif(['un'], ['Fırını ısıtın.', 'Unu yoğurun.', 'Önceden ısıtılmış fırında pişirin.']), tarif(['un'], ['Unu tavada kavurun.', 'Pişirin.'])],
  },
  'toplam-sure': {
    yakala: [tarif(['un'], ['Unu 15 dakika kavurun.', 'Yarım saat dinlendirin.'], '30 dakikada hazır!')],
    sus: [tarif(['un'], ['Unu 15 dakika kavurun.', '10 dakika dinlendirin.'], '30 dakikada hazır!'), tarif(['un'], ['Unu 25 dakika kavurun.', 'Bu sırada sosu 20 dakika kaynatın.'], '30 dakikada hazır!')],
  },
  'olmayan-adim': { yakala: [tarif(['un'], ['Unu eleyin.', '5. adımdaki sosu dökün.'])], sus: [tarif(['un'], ['Unu eleyin.', '1. adımdaki unu dökün.'])] },
  'kalani-yok': {
    yakala: [tarif(['1 bardak şeker'], ['Şekeri 5 dakika çırpın.', 'Kalan şekeri serpin.'])],
    sus: [tarif(['1 bardak şeker'], ['Şekerin yarısını çırpın.', 'Kalan şekeri serpin.']), tarif(['3 kaşık şeker'], ['2 kaşık şekeri çırpın.', 'Kalan şekeri serpin.'])],
  },
}

test('her kuralın örneği var', () => assert.deepEqual(Object.keys(ORNEK).sort(), Object.keys(KURALLAR).sort()))
for (const [kural, { yakala, sus }] of Object.entries(ORNEK)) {
  test(kural, () => {
    for (const m of yakala) assert.ok(kurallar(m).includes(kural), `yakalamadı: ${m}`)
    for (const m of sus) assert.ok(!kurallar(m).includes(kural), `boşuna uyardı: ${m}`)
  })
}

test('temiz bir metin tertemiz kalır', () => {
  assert.deepEqual(kurallar('Merhaba, 14 Ocak Perşembe günü 14.00-15.00 arası toplanıyoruz. İki konu var: bütçe ve takvim.'), [])
})

test('düzeltme uygulanınca pürüz gider, büyük harf korunur', () => {
  const m = 'Üç nedeni var:\n- a\n- b\n- c\n- d'
  const y = duzelt(m, denetle(m, { bugun })[0])
  assert.equal(y.split('\n')[0], 'Dört nedeni var:')
  assert.deepEqual(kurallar(y), [])
})

test('konumlar özgün metni gösterir (İ, I, satır sonu)', () => {
  const [b] = denetle('İIİ ışık\r\n14 Ocak Salı', { bugun })
  assert.equal(b.metin, '14 Ocak Salı')
  assert.deepEqual([b.satir, b.sutun], [2, 1])
})

test('gece yarısı yorumları doğru günleri verir', () => {
  const [b] = denetle('cuma gece 12’de', { bugun })
  assert.match(b.yorumlar[0], /1 Ocak Cuma 00\.00/)
  assert.match(b.yorumlar[1], /2 Ocak Cumartesi 00\.00/)
})

test('ek tanıma', () => {
  const re = (ad) => new RegExp(cekimli(ad))
  for (const [ad, s] of [['un', 'unu'], ['un', 'unla'], ['süt', 'sütü'], ['ekmek', 'ekmeği'], ['kitap', 'kitabı'], ['yumurta', 'yumurtaların']]) assert.match(s, re(ad))
  for (const [ad, s] of [['un', 'unutmayın'], ['un', 'bunu'], ['tuz', 'tuzak'], ['bal', 'balık']]) assert.doesNotMatch(s, re(ad))
})

test('sayı ve malzeme okuma', () => {
  assert.equal(sayiOku('1.250,50'), 1250.5)
  assert.equal(sayiOku('yirmi beş'), 25)
  assert.equal(malzemeAdi('2,5 su bardağı un (elenmiş)'), 'un')
  assert.equal(malzemeAdi('Yarım demet taze maydanoz'), 'maydanoz')
})

test('uzun ve düzensiz girdide takılmaz', () => {
  const t = performance.now()
  for (const p of ['12 ', '% ', 'on ', '1.', 'kalan un ', '- a\n', '1. un\n', 'saat 7 ']) denetle(p.repeat(8000), { bugun })
  assert.ok(performance.now() - t < 8000)
})

test('komut satırı', () => {
  const c = (args, input) => spawnSync(process.execPath, ['bin/puruz.js', ...args], { input, encoding: 'utf8' })
  assert.equal(c(['--bugun', '2026-12-29'], '14 Ocak Salı').status, 1)
  assert.equal(c([], 'merhaba').status, 0)
  assert.equal(c(['--kapat', 'yok'], '').status, 2)
  assert.equal(JSON.parse(c(['--json', '--bugun', '2026-12-29'], '14 Ocak Salı').stdout)[0].bulgular[0].kural, 'gun-tarih')
})

test('MCP sunucusu', () => {
  const satirlar = [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } }, { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' }, { id: 3, method: 'tools/call', params: { name: 'metni_denetle', arguments: { metin: '14 Ocak Salı', bugun: '2026-12-29' } } },
    { id: 4, method: 'tools/call', params: { name: 'metni_denetle', arguments: {} } }, { id: 5, method: 'yok' },
  ].map((x) => JSON.stringify({ jsonrpc: '2.0', ...x })).join('\n')
  const y = spawnSync(process.execPath, ['bin/puruz.js', '--mcp'], { input: `${satirlar}\nbozuk\n`, encoding: 'utf8' }).stdout.trim().split('\n').map((s) => JSON.parse(s))
  assert.equal(y.length, 6)
  assert.equal(y[0].result.protocolVersion, '2025-03-26')
  assert.equal(y[1].result.tools[0].name, 'metni_denetle')
  assert.equal(JSON.parse(y[2].result.content[0].text)[0].kural, 'gun-tarih')
  assert.equal(y[3].result.isError, true)
  assert.equal(y[4].error.code, -32601)
  assert.equal(y[5].error.code, -32700)
})
