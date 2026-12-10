import { useState } from 'react'
import { useLang } from '../lib/i18n'
import { sb, sbReady, waLink } from '../lib/store'
import { CONFIG } from '../lib/config'
import { Icon, useReveal, useTitle } from '../components/ui'

export default function Contact() {
  const { t, lang } = useLang()
  const [f, setF] = useState({ name: '', phone: '', message: '' })
  const [state, setState] = useState('') // '' | sending | ok | err
  const [err, setErr] = useState('')
  useTitle(`${t('ct.title')} | MASTER TOOLS`)
  useReveal([lang])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const send = async (e) => {
    e.preventDefault()
    const phone = f.phone.replace(/\D/g, '')
    if (!f.name.trim() || !f.message.trim()) return setErr(t('err.req'))
    if (!/^01[0125]\d{8}$/.test(phone)) return setErr(t('err.phone'))
    setErr(''); setState('sending')
    try {
      if (sbReady()) await sb('/rest/v1/messages', { method: 'POST', body: { name: f.name.trim(), phone, message: f.message.trim() }, headers: { Prefer: 'return=minimal' } })
      else if (CONFIG.WHATSAPP) window.open(waLink(`${f.name}\n${phone}\n\n${f.message}`), '_blank')
      else throw new Error('no backend')
      setState('ok'); setF({ name: '', phone: '', message: '' })
    } catch { setState('err') }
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
              <div><b>{t('ct.wa')}</b><p>{CONFIG.WHATSAPP ? <span dir="ltr">+{CONFIG.WHATSAPP}</span> : t('ct.waP')}</p>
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
