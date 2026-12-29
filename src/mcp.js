// Yapay zekâ uygulamaları için MCP sunucusu (stdio). Her satır bir JSON-RPC iletisidir.
import { createInterface } from 'node:readline'
import { denetle, KURALLAR, TURLER } from './index.js'

const SURUMLER = ['2025-06-18', '2025-03-26', '2024-11-05']

const ARAC = {
  name: 'metni_denetle',
  title: 'Türkçe metni denetle',
  description:
    'Türkçe metindeki takvim, hesap ve sayım çelişkilerini, iki anlama gelen zaman ifadelerini ve tariflerdeki kopuk adımları kesin kurallarla bulur. ' +
    'Mesaj, duyuru, rapor ya da tarif yazarken veya düzeltirken kullan. Araç metnin anlamını bilmez: ' +
    '"Ali tek çocuk" / "Ali\'nin ablası" gibi anlam çelişkilerini ayrıca kendin ara. Boş sonuç, metnin hatasız olduğunu göstermez.',
  inputSchema: {
    type: 'object',
    properties: {
      metin: { type: 'string', description: 'Denetlenecek metnin tamamı, satır sonları korunmuş.' },
      bugun: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'Metnin yazıldığı gün (YYYY-AA-GG). Verilmezse bugün.' },
    },
    required: ['metin'],
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
}

function calistir({ metin, bugun } = {}) {
  if (typeof metin !== 'string') throw new Error('metin alanı yazı olmalı')
  const m = bugun === undefined ? null : /^(\d{4})-(\d\d)-(\d\d)$/.exec(bugun)
  if (bugun !== undefined && !m) throw new Error('bugun YYYY-AA-GG biçiminde olmalı')
  return denetle(metin, m ? { bugun: new Date(+m[1], m[2] - 1, +m[3]) } : {}).map((b) => ({
    kural: b.kural, tur: TURLER[b.tur], satir: b.satir, metin: b.metin, baslik: b.baslik, neden: b.neden,
    yorumlar: b.yorumlar, oneri: b.oneri, duzeltilmis: b.duzeltme?.yeni,
  }))
}

export function yanitla({ id, method, params }, surum) {
  if (id === undefined) return null // bildirimlere yanıt verilmez
  const tamam = (result) => ({ jsonrpc: '2.0', id, result })
  if (method === 'initialize') return tamam({
    protocolVersion: SURUMLER.includes(params?.protocolVersion) ? params.protocolVersion : SURUMLER[0],
    capabilities: { tools: {} }, serverInfo: { name: 'puruz', version: surum },
  })
  if (method === 'ping') return tamam({})
  if (method === 'tools/list') return tamam({ tools: [ARAC] })
  if (method === 'tools/call') {
    if (params?.name !== ARAC.name) return { jsonrpc: '2.0', id, error: { code: -32602, message: `Böyle bir araç yok: ${params?.name}` } }
    try {
      return tamam({ content: [{ type: 'text', text: JSON.stringify(calistir(params.arguments), null, 2) }] })
    } catch (e) {
      return tamam({ isError: true, content: [{ type: 'text', text: e.message }] })
    }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Bilinmeyen yöntem: ${method}` } }
}

export function mcpBaslat(surum) {
  createInterface({ input: process.stdin }).on('line', (satir) => {
    if (!satir.trim()) return
    let y
    try { y = yanitla(JSON.parse(satir), surum) } catch { y = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Geçersiz JSON' } } }
    if (y) process.stdout.write(`${JSON.stringify(y)}\n`)
  })
}
