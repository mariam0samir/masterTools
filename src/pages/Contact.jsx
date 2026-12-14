// صفحة «تواصل معنا»: نص غامق فيه طرق التواصل كصفوف كبيرة، ونص فيه نفس لوح الورشة وعليه «كليب بورد» فيه الفورم.
// موضوع الرسالة بيتبعت كده: «[الموضوع] الرسالة» — ولوحة التحكم بتعرضه كتصنيف جنب الرسالة.
import { useState } from 'react'
import { useLang } from '../lib/i18n'
import { waLink, useSettings } from '../lib/store'
import { sendMessage, canSendInBackground } from '../lib/sendMessage'
import { CONFIG } from '../lib/config'
import { Icon, useReveal, useTitle } from '../components/ui'
import { T } from '../lib/i18n'
import '../styles/contact.css'

const TOPICS = {
  ar: ['استفسار عن سعر', 'طلب جملة', 'مشكلة في طلب', 'حاجة تانية'],
  en: ['Price question', 'Wholesale', 'Order issue', 'Something else'],
}

export default function Contact() {
  const { t, lang } = useLang()
  const ar = lang === 'ar'
  const [f, setF] = useState({ name: '', phone: '', message: '' })
  const [topic, setTopic] = useState(0)
  const [state, setState] = useState('') // '' | sending | ok | err
  const [err, setErr] = useState('')
  const c = useSettings().contact || {}
  useTitle(`${t('ct.title')} | MASTER TOOLS`, { desc: T('contact.x1') })
  useReveal([lang])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const send = async (e) => {
    e.preventDefault()
    const phone = f.phone.replace(/\D/g, '')
    if (!f.name.trim() || !f.message.trim()) return setErr(t('err.req'))
    if (!/^01[0125]\d{8}$/.test(phone)) return setErr(t('err.phone'))
    setErr('')
    const msg = { name: f.name.trim(), phone, message: `[${TOPICS.ar[topic]}] ${f.message.trim()}`, source: 'contact page' }
    if (canSendInBackground()) {
      const keep = f; setState('ok'); setF({ name: '', phone: '', message: '' })
      sendMessage(msg, { background: true }).catch(() => { setF(keep); setState('err') })
      return
    }
    setState('sending')
    try { await sendMessage(msg); setState('ok'); setF({ name: '', phone: '', message: '' }) } catch { setState('err') }
  }

  const phone = c.whatsapp || CONFIG.PHONE
  const rows = [
    CONFIG.WHATSAPP && { k: 'wa', icon: 'chat', label: t('ct.wa'), value: <span dir="ltr">{CONFIG.PHONE}</span>, href: waLink(''), ext: true, badge: ar ? 'الأسرع' : 'Fastest' },
    phone && { k: 'call', icon: 'phone', label: ar ? 'اتصل بينا' : 'Call us', value: <span dir="ltr">{CONFIG.PHONE}</span>, href: `tel:+${CONFIG.WHATSAPP}` },
    c.email && { k: 'mail', icon: 'mail', label: T('ct.mail'), value: <span dir="ltr">{c.email}</span>, href: `mailto:${c.email}` },
    (c[`address_${lang}`] || c.address_ar) && { k: 'addr', icon: 'pin', label: T('ct.addr'), value: c[`address_${lang}`] || c.address_ar, href: c.maps || null, ext: true },
    (c[`hours_${lang}`] || c.hours_ar) && { k: 'hours', icon: 'clock', label: T('ct.hours'), value: c[`hours_${lang}`] || c.hours_ar },
  ].filter(Boolean)

  return (
    <section className="cx">
      <div className="cx-info">
        <div className="cx-info-in">
          <p className="cx-k">{t('ct.title')}</p>
          <h1>{ar ? <>عندك سؤال؟<br /><em>إحنا هنا.</em></> : <>Got a question?<br /><em>We’re here.</em></>}</h1>
          <p className="cx-sub">{ar ? 'اختار الطريقة اللي تريحك — أو اكتبلنا على الكليب بورد وهنرد عليك.' : 'Pick whatever suits you — or write to us on the clipboard and we’ll get back to you.'}</p>
          <ul className="cx-rows">
            {rows.map((r, i) => {
              const In = (
                <>
                  <span className="cx-ic"><Icon name={r.icon} size={22} /></span>
                  <span className="cx-txt"><small>{r.label}{r.badge && <em>{r.badge}</em>}</small><b>{r.value}</b></span>
                  {r.href && <span className="cx-go" aria-hidden="true">{ar ? '↖' : '↗'}</span>}
                </>)
              return (
                <li key={r.k} data-reveal style={{ '--i': i }}>
                  {r.href ? <a className="cx-row" href={r.href} {...(r.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{In}</a> : <div className="cx-row">{In}</div>}
                </li>)
            })}
          </ul>
          <div className="cx-chips">
            <span><Icon name="cash" size={18} />{t('cod')}</span>
            <span><Icon name="truck" size={18} />{t('sv.ship')}</span>
          </div>
        </div>
      </div>

      <div className="cx-wall">
        <div className="cx-board" data-reveal="zoom">
          <span className="cx-hook" aria-hidden="true" />
          <form className="cx-clip" onSubmit={send} noValidate>
            <span className="cx-clamp" aria-hidden="true"><i /></span>
            {state === 'ok' ? (
              <div className="cx-done" role="status">
                <span className="cx-stamp">{ar ? 'اتبعت' : 'Sent'}<Icon name="check" size={22} /></span>
                <h2>{ar ? 'وصلتنا رسالتك' : 'We got your message'}</h2>
                <p>{t('ct.ok')}</p>
                <button type="button" className="cx-again" onClick={() => setState('')}>{ar ? 'ابعت رسالة تانية' : 'Send another'}</button>
              </div>
            ) : (
              <>
                <div className="cx-head">
                  <h2>{ar ? 'ابعتلنا رسالة' : 'Send us a message'}</h2>
                  <span className="cx-no">{new Date().toLocaleDateString(ar ? 'ar-EG' : 'en-GB')}</span>
                </div>
                <fieldset className="cx-topics">
                  <legend>{ar ? 'بخصوص إيه؟' : 'What about?'}</legend>
                  {TOPICS[ar ? 'ar' : 'en'].map((x, i) => (
                    <label key={x} className={topic === i ? 'on' : ''}><input type="radio" name="topic" checked={topic === i} onChange={() => setTopic(i)} />{x}</label>))}
                </fieldset>
                <div className="cx-two">
                  <label className="cx-f"><span>{t('name')} *</span><input value={f.name} onChange={set('name')} autoComplete="name" required /></label>
                  <label className="cx-f"><span>{t('phone')} *</span><input value={f.phone} onChange={set('phone')} type="tel" inputMode="numeric" placeholder="01xxxxxxxxx" autoComplete="tel" dir="ltr" required /></label>
                </div>
                <label className="cx-f"><span>{t('ct.message')} *</span><textarea value={f.message} onChange={set('message')} rows="5" required /></label>
                {err && <p className="cx-err" role="alert">{err}</p>}
                {state === 'err' && <p className="cx-err" role="alert">{t('ct.err')}</p>}
                <button className="cx-send" disabled={state === 'sending'}>{state === 'sending' ? t('ct.sending') : t('ct.send')}<span aria-hidden="true">{ar ? '←' : '→'}</span></button>
              </>
            )}
          </form>
        </div>
      </div>
    </section>
  )
}
