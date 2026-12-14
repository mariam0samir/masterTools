// طلبات اتحفظت مؤقتًا كرسالة (لما قاعدة البيانات رفضت الطلب) — اللوحة بتنقلها لجدول الطلبات لوحدها
import { ORDER_TAG } from '../lib/delivery'

export const isOrderMsg = (m) => String(m?.message || '').startsWith('🛒')

const num = (s) => Number(String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d.]/g, '')) || 0

// بيرجّع صف جاهز لجدول الطلبات، أو null لو مش قادر يفهم الرسالة
export function parseOrderMsg(m) {
  const text = String(m.message)
  const first = text.split('\n')[0]
  const tmp = first.replace(ORDER_TAG, '').replace('🛒', '').replace(/\(.*\)/, '').replace('طلب', '').trim()
  const body = text.slice(first.length + 1).trim()
  let row = null
  if (body.startsWith('{')) { try { row = JSON.parse(body) } catch { /* */ } }
  if (!row) {
    // الشكل القديم: نص الطلب زي ما بيتبعت على الواتساب
    const lines = body.split('\n').map((l) => l.trim())
    const val = (...keys) => { const l = lines.find((x) => keys.some((k) => x.startsWith(k))); return l ? l.slice(l.indexOf(':') + 1).trim() : '' }
    const items = lines.filter((l) => l.startsWith('•')).map((l) => {
      const mm = l.slice(1).match(/^(.*)×\s*([\d٠-٩]+)\s*=\s*(.*)$/)
      if (!mm) return null
      const qty = num(mm[2]) || 1
      return { name_ar: mm[1].trim(), qty, price: num(mm[3]) / qty }
    }).filter(Boolean)
    if (!items.length) return null
    const shipping = num(val('الشحن'))
    const total = num(val('الإجمالي')) || items.reduce((a, i) => a + i.qty * i.price, 0) + shipping
    row = {
      name: val('الاسم') || m.name, phone: val('رقم الموبايل', 'الموبايل') || m.phone,
      governorate: val('المحافظة') || '—', city: val('المدينة') || '—', address: val('العنوان') || '—',
      notes: val('ملاحظات') || null, items, shipping, total, subtotal: total - shipping,
    }
  }
  const note = tmp ? `رقمه المؤقت للعميل: ${tmp}` : ''
  return {
    name: row.name || m.name, phone: row.phone || m.phone,
    governorate: row.governorate || '—', city: row.city || '—', address: row.address || '—',
    notes: [row.notes, note].filter(Boolean).join(' — ') || null,
    items: row.items, subtotal: +row.subtotal || 0, shipping: +row.shipping || 0, total: +row.total || 0,
    lang: row.lang || 'ar', status: 'new', needs_review: true, created_at: m.created_at,
  }
}

// بينقل كل الطلبات المؤقتة لجدول الطلبات ويمسحها من الرسائل. بيرجّع عدد اللي اتنقل
export async function importOrderMessages(api, msgs) {
  let moved = 0
  for (const m of msgs.filter(isOrderMsg)) {
    const row = parseOrderMsg(m)
    if (!row) continue
    try {
      await api('/rest/v1/orders', { method: 'POST', body: row, headers: { Prefer: 'return=minimal' } })
      await api(`/rest/v1/messages?id=eq.${m.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
      moved++
    } catch (e) { console.warn('[MT admin] import order:', e.message) }
  }
  return moved
}
