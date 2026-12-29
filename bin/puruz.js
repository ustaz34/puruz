#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { mcpBaslat } from '../src/mcp.js'
import { denetle, KURALLAR, TURLER } from '../src/index.js'

const YARDIM = `Kullanım: puruz [seçenekler] <dosya...>     (dosya yoksa standart girdi okunur)

  --json             makinenin okuyacağı çıktı
  --bugun 2027-01-05 göreli tarihlerin dayanağı
  --kapat a,b        kural kapat
  --kurallar         kuralları listele
  --mcp              yapay zekâ uygulamaları için MCP sunucusu olarak çalış

Çıkış kodu: 0 temiz, 1 pürüz var, 2 kullanım hatası.`

try {
  const { values: v, positionals } = parseArgs({
    allowPositionals: true,
    options: { json: { type: 'boolean' }, bugun: { type: 'string' }, kapat: { type: 'string' }, kurallar: { type: 'boolean' }, mcp: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  })
  if (v.help) { console.log(YARDIM); process.exit(0) }
  if (v.kurallar) { for (const [k, [t]] of Object.entries(KURALLAR)) console.log(`${k.padEnd(18)}${TURLER[t]}`); process.exit(0) }
  if (v.mcp) mcpBaslat(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version)
  else denetleVeYaz(v, positionals)
} catch (e) {
  console.error(e.message)
  process.exitCode = 2
}

function denetleVeYaz(v, positionals) {
  const kapali = v.kapat?.split(',') ?? []
  for (const k of kapali) if (!KURALLAR[k]) throw new Error(`Böyle bir kural yok: ${k}`)
  let bugun = new Date()
  if (v.bugun) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v.bugun)
    if (!m) throw new Error('--bugun YYYY-AA-GG biçiminde olmalı')
    bugun = new Date(+m[1], m[2] - 1, +m[3])
  }
  const sonuc = (positionals.length ? positionals : ['-']).map((dosya) => ({
    dosya, bulgular: denetle(readFileSync(dosya === '-' ? 0 : dosya, 'utf8').replace(/^\uFEFF/, ''), { bugun, kapali }),
  }))
  if (v.json) console.log(JSON.stringify(sonuc, null, 2))
  else for (const { dosya, bulgular } of sonuc) for (const b of bulgular) {
    console.log(`${dosya}:${b.satir}:${b.sutun}  ${TURLER[b.tur]}: ${b.baslik}  [${b.kural}]`)
    console.log(`    ${b.neden}`)
    for (const y of b.yorumlar ?? []) console.log(`    • ${y}`)
    if (b.oneri) console.log(`    Öneri: ${b.oneri}`)
  }
  process.exitCode = sonuc.some((s) => s.bulgular.length) ? 1 : 0
}
