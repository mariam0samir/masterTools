// إرسال الطلبات والرسايل — فورم «محتاج مساعدة تختار؟» وصفحة «تواصل معانا» وإتمام الطلب
// كل طلب أو رسالة بيروح لحاجتين مع بعض:
//   1) Google Form (VITE_GFORM): بيتسجّل سطر في Google Sheet + جوجل بيبعت إيميل «رد جديد» — مجاني ومن غير حد
//   2) إيميل فيه التفاصيل كاملة: EmailJS (أول 200 في الشهر مجانًا)
//      ولو EmailJS خلص رصيده أو فشل ← FormSubmit (VITE_FORM_EMAIL) احتياطي
// لو الإيميل فشل، الطلب مش بيضيع لأنه متسجّل في الشيت.
import { CONFIG } from './config'
import { sb, sbReady, waLink } from './store'

const emailjsReady = () => !!(CONFIG.EMAILJS_SERVICE && CONFIG.EMAILJS_TEMPLATE && CONFIG.EMAILJS_KEY)
const otherReady = () => !!(CONFIG.FORM_KEY || CONFIG.FORM_EMAIL || CONFIG.FORM_ENDPOINT)
const gform = parseGForm(CONFIG.GFORM)
export const emailReady = () => !!gform || emailjsReady() || otherReady()

// type: 'order' | 'message' — fields: { 'الاسم': '…' } بيظهروا في الإيميل كجدول
export async function sendEmail(args, tries = 2) {
  const sheetBefore = !!args.sheetDone // متسجّل في الشيت قبل كده ← المطلوب الإيميل بس
  // لو الطلب اتسجّل في الشيت قبل كده (والإيميل بس اللي بيتعاد) مش بنسجّله تاني، عشان مايتكررش
  const sheet = gform && !args.sheetDone ? toGForm(args).then(() => { args.sheetDone = true; return true }, (e) => { console.warn('[MT] google form failed:', e.message); return false }) : Promise.resolve(!!args.sheetDone)
  const mail = (async () => {
    for (let i = 0; i < tries; i++) {
      try { return await sendMailOnce(args) }
      catch (e) { console.warn('[MT] email failed:', e.message); if (i < tries - 1) await new Promise((r) => setTimeout(r, 1500)) }
    }
    return false
  })()
  const [inSheet, mailed] = await Promise.all([sheet, mail])
  if (sheetBefore ? !mailed : !inSheet && !mailed) throw new Error('not delivered')
  return true
}

async function sendMailOnce(args) {
  if (emailjsReady()) {
    try { return await viaEmailJS(args) }
    catch (e) { console.warn('[MT] emailjs failed (ممكن الـ 200 بتوع الشهر خلصوا):', e.message); if (!otherReady()) throw e }
  }
  if (otherReady()) return viaService(args)
  return false
}

// ─── Google Form ───
// VITE_GFORM = اللينك اللي بيطلع من «Get pre-filled link» بعد ما تكتبي في كل خانة اسمها الإنجليزي:
// type, order, name, phone, address, products, total, message
function parseGForm(link) {
  try {
    if (!link) return null
    const u = new URL(link)
    const map = {}
    for (const [k, v] of u.searchParams) if (k.startsWith('entry.')) map[v.trim().toLowerCase()] = k
    if (!Object.keys(map).length) return null
    return { action: u.origin + u.pathname.replace(/\/(viewform|edit)$/, '/formResponse'), map }
  } catch { return null }
}
async function toGForm({ type = 'message', fields }) {
  const f = fields
  const val = {
    type: type === 'order' ? 'طلب' : 'رسالة',
    order: f['رقم الطلب'] || '',
    name: f['الاسم'] || '',
    phone: f['الموبايل'] || '',
    address: [f['المحافظة'], f['المدينة / المنطقة'], f['العنوان'], f['ملاحظات'] && `ملاحظات: ${f['ملاحظات']}`].filter(Boolean).join(' — '),
    products: [f['المنتجات'], f['الشحن'] && `الشحن: ${f['الشحن']}`].filter(Boolean).join('\n'),
    total: f['الإجمالي'] || '',
    message: [f['الرسالة'], f['الإيميل'] && `الإيميل: ${f['الإيميل']}`, f['من صفحة'] && `من: ${f['من صفحة']}`].filter(Boolean).join('\n'),
  }
  const body = new URLSearchParams()
  for (const [slot, entry] of Object.entries(gform.map)) if (val[slot] != null) body.append(entry, val[slot])
  // جوجل مش بيسمح بقراية الرد (no-cors)، فلو الطلب وصل لجوجل من غير خطأ شبكة بنعتبره اتسجل
  await fetch(gform.action, { method: 'POST', mode: 'no-cors', keepalive: true, body })
}

// ─── EmailJS ───
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')
const htmlTable = (fields, title) => `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:14px;color:#111827"><h2 style="margin:0 0 12px;color:#f42c37">${esc(title)}</h2><table style="border-collapse:collapse">${
  Object.entries(fields).map(([k, v]) => `<tr><th style="text-align:right;padding:8px 12px;background:#f3f4f6;border:1px solid #e5e7eb;white-space:nowrap">${esc(k)}</th><td style="padding:8px 12px;border:1px solid #e5e7eb">${esc(v)}</td></tr>`).join('')}</table></div>`
async function viaEmailJS({ type = 'message', subject, fields, replyTo = '' }) {
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: CONFIG.EMAILJS_SERVICE, template_id: CONFIG.EMAILJS_TEMPLATE, user_id: CONFIG.EMAILJS_KEY,
      template_params: {
        subject, html: htmlTable(fields, type === 'order' ? 'طلب جديد من الموقع' : 'رسالة جديدة من الموقع'),
        text: Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n'),
        name: fields['الاسم'] || '', phone: fields['الموبايل'] || '', reply_to: replyTo,
        // نفس البيانات بأسماء قالب «Contact Us» الجاهز في EmailJS، عشان التفاصيل تظهر حتى لو القالب ما اتعدّلش
        title: subject, message: Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n'), email: replyTo || fields['الموبايل'] || '',
        time: new Date().toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }),
      },
    }),
  })
  if (!res.ok) throw new Error(`emailjs ${res.status} ${await res.text().catch(() => '')}`)
  return true
}

// FormSubmit بيرجّع خطأ 500 لو أسماء الخانات عربي — فبنبعتها بأسماء إنجليزي (القيم نفسها عربي عادي)
const EN = { 'رقم الطلب': 'Order number', 'المنتجات': 'Products', 'الشحن': 'Shipping', 'الإجمالي': 'Total', 'الاسم': 'Name', 'الموبايل': 'Phone', 'الإيميل': 'Email',
  'المحافظة': 'Governorate', 'المدينة / المنطقة': 'City', 'العنوان': 'Address', 'ملاحظات': 'Notes', 'طريقة الدفع': 'Payment', 'الرسالة': 'Message', 'من صفحة': 'Page' }
async function viaService({ subject, fields, replyTo = '' }) {
  const body = {}
  for (const [k, v] of Object.entries(fields)) body[EN[k] || k.replace(/[^\w ]/g, '').trim() || 'Field'] = v
  let url
  if (CONFIG.FORM_KEY) {
    url = 'https://api.web3forms.com/submit'
    Object.assign(body, { access_key: CONFIG.FORM_KEY, subject, from_name: 'MASTER TOOLS Website' }, replyTo ? { replyto: replyTo } : {})
  } else if (CONFIG.FORM_EMAIL) {
    url = `https://formsubmit.co/ajax/${encodeURIComponent(CONFIG.FORM_EMAIL)}`
    Object.assign(body, { _subject: subject, _template: 'table', _captcha: 'false' }, replyTo ? { _replyto: replyTo } : {})
  } else {
    url = CONFIG.FORM_ENDPOINT
    Object.assign(body, { subject, _subject: subject, _template: 'table', _captcha: 'false' })
  }
  const res = await fetch(url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`email ${res.status}`)
  const j = await res.json().catch(() => ({}))
  if (j && (j.success === false || j.success === 'false')) throw new Error(j.message || 'email failed')
  return true
}

// background = true: الفورم بيقول «اتبعت» على طول، والإرسال بيكمل في الخلفية (من غير ما يفتح واتساب لوحده)
export const canSendInBackground = () => emailReady() || sbReady()
export async function sendMessage({ name, phone, email = '', message, source = 'website' }, { background = false } = {}) {
  const { deliver } = await import('./delivery')
  const ok = await deliver({
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    mail: { type: 'message', subject: `رسالة جديدة من موقع MASTER TOOLS — ${name}`, fields: { 'الاسم': name, 'الموبايل': phone, ...(email ? { 'الإيميل': email } : {}), 'الرسالة': message, 'من صفحة': source }, replyTo: email },
    db: { name, phone, message: email ? `${message}\n\n${email}` : message },
  })
  if (ok) return 'sent'
  // متحفظة على الجهاز وهتتبعت لوحدها — بس كمان نديله الواتساب
  if (CONFIG.WHATSAPP && !background) { window.open(waLink(`${name}\n${phone}\n\n${message}`), '_blank'); return 'wa' }
  throw new Error('queued')
}

// تجربة من لوحة التحكم: بتبعت إيميل تجربة من طريق واحد بس (عشان نعرف إنه شغال)
export async function testEmailRoute(route) {
  const args = { type: 'message', subject: route === 'backup' ? 'تجربة الإيميل الاحتياطي — MASTER TOOLS' : 'تجربة EmailJS — MASTER TOOLS', fields: { 'الاسم': 'تجربة من لوحة التحكم', 'الرسالة': 'لو الإيميل ده وصلك يبقى الطريق ده شغال تمام.', 'الوقت': new Date().toLocaleString('ar-EG') } }
  if (route === 'backup') {
    if (!otherReady()) throw new Error('مفيش إيميل احتياطي متظبط (VITE_FORM_EMAIL)')
    return viaService(args)
  }
  if (!emailjsReady()) throw new Error('EmailJS مش متظبط')
  return viaEmailJS(args)
}
