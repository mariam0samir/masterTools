// ═══════ توصيل الطلبات والرسايل — «ما يفشلش أبدًا» ═══════
// كل طلب/رسالة بيتبعت بكل الطرق المتاحة مع بعض:
//   1) قاعدة البيانات (Supabase): الطلب في جدول «الطلبات» والرسالة في «الرسائل»
//   2) الإيميل: EmailJS، ولو فشل ← FormSubmit (+ Google Form لو متظبط) — كل واحد بيتجرّب كذا مرة
//   3) لو كله فشل (النت قاطع مثلًا): الطلب بيتحفظ على جهاز العميل ويتبعت لوحده أول ما النت يرجع
//      أو أول ما يفتح الموقع تاني — وفي نفس الوقت بيظهر له زرار يبعته على واتساب.
import { sb, sbReady } from './store'
import { sendEmail, emailReady } from './sendMessage'

const KEY = 'mt-outbox'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
const write = (list) => { try { list.length ? localStorage.setItem(KEY, JSON.stringify(list)) : localStorage.removeItem(KEY) } catch { /* */ } }

async function toDb(db) {
  if (!sbReady() || !db) return false
  if (db.table === 'orders') {
    // الطلب بيتسجّل في جدول الطلبات. لو قاعدة البيانات رفضته، بيتحفظ مؤقتًا بالبيانات كاملة
    // ولوحة التحكم بتنقله لوحدها لـ«الطلبات» أول ما تفتح — عمره ما بيظهر في «الرسائل».
    try { await sb('/rest/v1/orders', { method: 'POST', body: db.row, headers: { Prefer: 'return=minimal' } }); return true }
    catch (e) {
      console.warn('[MT] orders insert:', e.message)
      let raw = JSON.stringify(db.row)
      if (raw.length > 1900) raw = JSON.stringify({ ...db.row, items: db.row.items.map(({ slug, qty, price, name_ar }) => ({ slug, qty, price, name_ar: String(name_ar || '').slice(0, 40) })) })
      await sb('/rest/v1/messages', { method: 'POST', body: { name: String(db.row.name).slice(0, 120), phone: db.row.phone, message: `${ORDER_TAG}${db.num || ''}\n${raw}`.slice(0, 2000) }, headers: { Prefer: 'return=minimal' } })
      return true
    }
  }
  await sb('/rest/v1/messages', { method: 'POST', body: { name: String(db.name).slice(0, 120), phone: String(db.phone).slice(0, 40), message: String(db.message).slice(0, 2000) }, headers: { Prefer: 'return=minimal' } })
  return true
}
export const ORDER_TAG = '🛒 طلب '

// job = { id, mail: {type, subject, fields, replyTo}, db: {name, phone, message} | null, needEmail, needDb }
// بيرجّع true لو وصل بأي طريقة
export async function deliver(job, { queue = true } = {}) {
  const j = { needEmail: emailReady(), needDb: !!job.db && sbReady(), ...job }
  // الأول نحفظ في Supabase. اللي اتحفظ هناك، Supabase نفسه بيسجّله في الشيت (sheet-sync.sql)
  // فالموقع بيبعت للشيت بنفسه بس لو الحفظ في Supabase فشل — عشان مايتسجّلش مرتين
  const stored = j.needDb ? await toDb(j.db).catch((e) => { console.warn('[MT] db:', e.message); return false }) : false
  if ((stored || job.alreadySaved) && j.mail) j.mail = { ...j.mail, sheetDone: true }
  const mailed = j.needEmail ? await sendEmail(j.mail, 3).then((x) => !!x, (e) => { console.warn('[MT] email:', e.message); return false }) : false
  const left = { ...j, needEmail: j.needEmail && !mailed, needDb: j.needDb && !stored }
  if (queue && (left.needEmail || left.needDb)) {
    // لسه فيه طريقة ما وصلتش ← نحفظه ونجرّب تاني بعدين
    write([...read().filter((x) => x.id !== j.id), { ...left, tries: (j.tries || 0) + 1, at: Date.now() }])
    kick()
  }
  return mailed || stored || !!job.alreadySaved
}

// بيبعت اللي متحفظ — بيشتغل أول ما الموقع يفتح، ولما النت يرجع، وكل دقيقة طول ما فيه حاجة مستنية
let timer = null, busy = false
export async function flushOutbox() {
  if (busy || (typeof navigator !== 'undefined' && navigator.onLine === false)) return
  busy = true
  try {
    for (const job of read()) {
      if (job.tries > 40) { write(read().filter((x) => x.id !== job.id)); continue }
      const stored = job.needDb ? await toDb(job.db).catch(() => false) : true
      if (job.needDb && stored && job.mail) job.mail = { ...job.mail, sheetDone: true }
      const mailed = job.needEmail ? await sendEmail(job.mail, 1).then((x) => !!x, () => false) : true
      const rest = read().filter((x) => x.id !== job.id)
      if (mailed && stored) write(rest)
      else write([...rest, { ...job, needEmail: job.needEmail && !mailed, needDb: job.needDb && !stored, tries: (job.tries || 0) + 1 }])
    }
  } finally { busy = false }
  if (!read().length && timer) { clearInterval(timer); timer = null }
}
function kick() { if (!timer && typeof window !== 'undefined') timer = setInterval(flushOutbox, 60000) }
export function startOutbox() {
  if (typeof window === 'undefined') return
  addEventListener('online', flushOutbox)
  if (read().length) { kick(); setTimeout(flushOutbox, 2500) }
}
