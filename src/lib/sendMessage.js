// إرسال رسائل التواصل — نفس الدالة للفورم اللي في الهوم وفي صفحة «تواصل معنا»
// الترتيب: 1) لينك الإيميل (VITE_FORM_ENDPOINT)  2) Supabase  3) واتساب
import { CONFIG } from './config'
import { sb, sbReady, waLink } from './store'

export async function sendMessage({ name, phone, email = '', message, source = 'website' }) {
  if (CONFIG.FORM_ENDPOINT) {
    const fd = new FormData()
    if (CONFIG.FORM_KEY) fd.append('access_key', CONFIG.FORM_KEY)
    fd.append('subject', `رسالة جديدة من موقع MASTER TOOLS — ${name}`)
    fd.append('from_name', 'MASTER TOOLS Website')
    fd.append('name', name); fd.append('phone', phone)
    if (email) { fd.append('email', email); fd.append('replyto', email) }
    fd.append('message', message); fd.append('page', source)
    fd.append('_captcha', 'false'); fd.append('_template', 'table')
    const res = await fetch(CONFIG.FORM_ENDPOINT, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error(`form ${res.status}`)
    const j = await res.json().catch(() => ({}))
    if (j && (j.success === false || j.success === 'false')) throw new Error(j.message || 'form failed')
    return 'email'
  }
  if (sbReady()) {
    await sb('/rest/v1/messages', { method: 'POST', body: { name, phone, message: email ? `${message}\n\n${email}` : message }, headers: { Prefer: 'return=minimal' } })
    return 'db'
  }
  if (CONFIG.WHATSAPP) { window.open(waLink(`${name}\n${phone}\n\n${message}`), '_blank'); return 'wa' }
  throw new Error('no backend')
}
