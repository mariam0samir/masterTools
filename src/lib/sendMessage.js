// إرسال الفورمز على الإيميل — فورم «محتاج مساعدة تختار؟» وصفحة «تواصل معانا» وإتمام الطلب
// الإيميل بيتبعت بخدمة مجانية من غير سيرفر:
//   • FormSubmit (الأسهل): VITE_FORM_EMAIL = الإيميل بتاعك — أول رسالة بيجيلك إيميل «Activate» دوسي عليه مرة واحدة
//   • Web3Forms: VITE_FORM_KEY = المفتاح اللي بيوصلك على الإيميل
//   • أي خدمة تانية: VITE_FORM_ENDPOINT
import { CONFIG } from './config'
import { sb, sbReady, waLink } from './store'

export const emailReady = () => !!(CONFIG.FORM_KEY || CONFIG.FORM_EMAIL || CONFIG.FORM_ENDPOINT)

// fields: { 'الاسم': '…', 'الموبايل': '…' } — بيظهروا في الإيميل كجدول
export async function sendEmail(args, tries = 2) {
  try { return await sendEmailOnce(args) }
  catch (e) { if (tries > 1) { await new Promise((r) => setTimeout(r, 1500)); return sendEmail(args, tries - 1) } throw e }
}

async function sendEmailOnce({ subject, fields, replyTo = '' }) {
  if (!emailReady()) return false
  const body = { ...fields }
  let url, opts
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
  opts = { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) }
  const res = await fetch(url, opts)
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
