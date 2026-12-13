// إرسال الفورمز على الإيميل — فورم «محتاج مساعدة تختار؟» وصفحة «تواصل معانا» وإتمام الطلب
// الترتيب:
//   1) Google Apps Script (VITE_GOOGLE_SCRIPT): مجاني من جوجل، بيبعت الإيميل من Gmail بتاعك
//      وبيسجّل كل طلب ورسالة في Google Sheet — الشرح في google-apps-script/README.md
//   2) لو جوجل فشل أو مش متظبط: FormSubmit (VITE_FORM_EMAIL) أو Web3Forms (VITE_FORM_KEY) أو VITE_FORM_ENDPOINT
import { CONFIG } from './config'
import { sb, sbReady, waLink } from './store'

const otherReady = () => !!(CONFIG.FORM_KEY || CONFIG.FORM_EMAIL || CONFIG.FORM_ENDPOINT)
export const emailReady = () => !!CONFIG.GOOGLE_SCRIPT || otherReady()

// type: 'order' | 'message' — fields: { 'الاسم': '…' } بيظهروا في الإيميل كجدول وفي الشيت كأعمدة
export async function sendEmail(args, tries = 2) {
  try { return await sendEmailOnce(args) }
  catch (e) { if (tries > 1) { await new Promise((r) => setTimeout(r, 1500)); return sendEmail(args, tries - 1) } throw e }
}

async function sendEmailOnce(args) {
  if (CONFIG.GOOGLE_SCRIPT) {
    try { return await viaGoogle(args) }
    catch (e) { console.warn('[MT] google script failed:', e.message); if (!otherReady()) throw e }
  }
  if (otherReady()) return viaService(args)
  return false
}

async function viaGoogle({ type = 'message', subject, fields, replyTo = '' }) {
  // text/plain عشان المتصفح ما يعملش طلب CORS إضافي — جوجل بيقراه JSON عادي
  const res = await fetch(CONFIG.GOOGLE_SCRIPT, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ type, subject, fields, replyTo }) })
  if (!res.ok) throw new Error(`google ${res.status}`)
  const j = await res.json().catch(() => null)
  if (!j || j.ok !== true) throw new Error(j?.error || 'google failed')
  return true
}

async function viaService({ subject, fields, replyTo = '' }) {
  const body = { ...fields }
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
  let sent = false
  if (emailReady()) {
    sent = await sendEmail({
      type: 'message',
      subject: `رسالة جديدة من موقع MASTER TOOLS — ${name}`,
      fields: { 'الاسم': name, 'الموبايل': phone, ...(email ? { 'الإيميل': email } : {}), 'الرسالة': message, 'من صفحة': source },
      replyTo: email,
    }).catch((e) => { console.error('[MT] email failed:', e.message); return false })
  }
  if (sbReady()) {
    try { await sb('/rest/v1/messages', { method: 'POST', body: { name, phone, message: email ? `${message}\n\n${email}` : message }, headers: { Prefer: 'return=minimal' } }); sent = true }
    catch (e) { if (!sent) throw e }
  }
  if (sent) return 'email'
  if (CONFIG.WHATSAPP && !background) { window.open(waLink(`${name}\n${phone}\n\n${message}`), '_blank'); return 'wa' }
  throw new Error('no backend')
}
