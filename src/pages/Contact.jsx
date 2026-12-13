import { useState } from 'react'
import { useLang } from '../lib/i18n'
import { waLink } from '../lib/store'
import { sendMessage, canSendInBackground } from '../lib/sendMessage'
import { CONFIG } from '../lib/config'
import { Icon, useReveal, useTitle } from '../components/ui'

export default function Contact() {
  const { t, lang } = useLang()
  const [f, setF] = useState({ name: '', phone: '', message: '' })
  const [state, setState] = useState('') // '' | sending | ok | err
  const [err, setErr] = useState('')
  useTitle(`${t('ct.title')} | MASTER TOOLS`, { desc: lang === 'ar' ? 'تواصل مع ماستر تولز: اسأل عن الأسعار والمواصفات والتوصيل، أو ابعتلنا على واتساب.' : 'Contact MASTER TOOLS about prices, specs and delivery, or message us on WhatsApp.' })
  useReveal([lang])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const send = async (e) => {
    e.preventDefault()
    const phone = f.phone.replace(/\D/g, '')
    if (!f.name.trim() || !f.message.trim()) return setErr(t('err.req'))
    if (!/^01[0125]\d{8}$/.test(phone)) return setErr(t('err.phone'))
    setErr('')
    const msg = { name: f.name.trim(), phone, message: f.message.trim(), source: 'contact page' }
    if (canSendInBackground()) {
      // «اتبعت» بتظهر على طول، والإيميل بيتبعت في الخلفية — لو فشل بنرجّع الكلام ونطلع رسالة
      const keep = f; setState('ok'); setF({ name: '', phone: '', message: '' })
      sendMessage(msg, { background: true }).catch(() => { setF(keep); setState('err') })
      return
    }
    setState('sending')
    try { await sendMessage(msg); setState('ok'); setF({ name: '', phone: '', message: '' }) } catch { setState('err') }
  }

  return (
    <>
      <section className="ct-hero">
        <img src="/img/banner-case.webp" alt="" />
        <div><h1>{t('ct.title')}</h1><p>{t('ct.sub')}</p></div>
      </section>
      <section className="sec wrap">
        <div className="ct-grid">
          <form className="ct-form" onSubmit={send} noValidate data-reveal="left">
            <div className="row2">
              <label><span>{t('name')} *</span><input value={f.name} onChange={set('name')} autoComplete="name" required /></label>
              <label><span>{t('phone')} *</span><input value={f.phone} onChange={set('phone')} type="tel" inputMode="numeric" placeholder="01xxxxxxxxx" autoComplete="tel" required /></label>
            </div>
            <label><span>{t('ct.message')} *</span><textarea value={f.message} onChange={set('message')} rows="6" required /></label>
            {err && <p className="err" role="alert">{err}</p>}
            {state === 'ok' && <p className="ok" role="status">{t('ct.ok')}</p>}
            {state === 'err' && <p className="err" role="alert">{t('ct.err')}</p>}
            <button className="btn btn-dark btn-block" disabled={state === 'sending'}>{state === 'sending' ? t('ct.sending') : t('ct.send')}</button>
          </form>
          <div className="ct-side">
            <div className="ct-card" data-reveal="right" style={{ '--i': 0 }}>
              <span><Icon name="chat" size={22} /></span>
              <div><b>{t('ct.wa')}</b><p>{CONFIG.WHATSAPP ? <span dir="ltr">{CONFIG.PHONE}</span> : t('ct.waP')}</p>
                {CONFIG.WHATSAPP && <a className="btn btn-wa" href={waLink('')} target="_blank" rel="noopener noreferrer">{t('ct.waBtn')}</a>}</div>
            </div>
            <div className="ct-card" data-reveal="right" style={{ '--i': 1 }}><span><Icon name="cash" size={22} /></span><div><b>{t('ct.pay')}</b><p>{t('cod')}</p></div></div>
            <div className="ct-card" data-reveal="right" style={{ '--i': 2 }}><span><Icon name="truck" size={22} /></span><div><b>{t('ct.ship')}</b><p>{t('sv.ship')}</p></div></div>
          </div>
        </div>
      </section>
    </>
  )
}
