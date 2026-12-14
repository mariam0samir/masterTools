import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, useSettings, sb, sbReady, waLink } from '../lib/store'
import { CONFIG } from '../lib/config'
import { GOVERNORATES } from '../data/defaults'
import { Icon, useTitle } from '../components/ui'
import { deliver } from '../lib/delivery'
import { T } from '../lib/i18n'

const loadDraft = () => { try { return JSON.parse(sessionStorage.getItem('mt-co') || '{}') } catch { return {} } }

export default function Checkout() {
  const { t, tx, lang, ar, money } = useLang()
  const { items, subtotal, clear } = useCart()
  const ship = Number(useSettings().shipping_fee || 0)
  const [f, setF] = useState(loadDraft)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  useTitle(`${t('co.title')} | MASTER TOOLS`, { noindex: true })

  const set = (k) => (e) => { const n = { ...f, [k]: e.target.value }; setF(n); try { sessionStorage.setItem('mt-co', JSON.stringify(n)) } catch {} }
  const phone = (f.phone || '').replace(/\D/g, '')
  const check = () => (!f.name || !f.governorate || !f.city || !f.address ? t('err.req') : !/^01[0125]\d{8}$/.test(phone) ? t('err.phone') : '')
  const text = () => [`${t('co.title')} — MASTER TOOLS`, ...items.map((i) => `• ${tx(i, 'name')} × ${i.qty} = ${money(i.qty * i.price)}`),
    `${t('co.shipping')}: ${money(ship)}`, `${t('co.total')}: ${money(subtotal + ship)}`, '',
    `${t('name')}: ${f.name}`, `${t('phone')}: ${phone}`, `${t('gov')}: ${f.governorate}`, `${t('city')}: ${f.city}`, `${t('address')}: ${f.address}`, f.notes ? `${t('notes')}: ${f.notes}` : ''].join('\n')

  const submit = async (e) => {
    e.preventDefault()
    const er = check(); setErr(er); if (er) return
    setBusy(true)
    try {
      let num = ''
      let saved = false
      if (sbReady()) {
        // الأسعار بتتحسب في قاعدة البيانات (create_order) — مش من المتصفح.
        // لو قاعدة البيانات فشلت لأي سبب، الطلب بيكمّل على الإيميل وما يقفش.
        try {
          const r = await sb('/rest/v1/rpc/create_order', { method: 'POST', body: { payload: { ...f, phone, lang, items: items.map((i) => ({ id: i.slug || i.id, slug: i.slug, qty: i.qty, price: i.price, name_ar: i.name_ar })) } } })
          num = String(r?.order_number ?? '')
          saved = !!num
        } catch (ex) {
          console.error('[MT] create_order failed:', ex.message)
          // تسجيل مباشر في جدول الطلبات (بيظهر في اللوحة وعليه «راجعيه»)
          try {
            const sub = items.reduce((a, i) => a + i.qty * i.price, 0)
            await sb('/rest/v1/orders', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: {
              name: f.name, phone, governorate: f.governorate, city: f.city, address: f.address,
              notes: f.notes || null, items: items.map((i) => ({ slug: i.slug, name_ar: i.name_ar, price: i.price, qty: i.qty })),
              subtotal: sub, shipping: ship, total: sub + ship, lang, status: 'new', needs_review: true,
            } })
            saved = true
          } catch (ex2) { console.error('[MT] direct order insert failed:', ex2.message) }
        }
      }
      // رقم طلب مؤقت لو قاعدة البيانات لسه مش متوصلة
      if (!num) { const d = new Date(); num = `MT-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}` }
      const em = (n) => `${Number(n || 0).toLocaleString('en-US')} ج.م` // أرقام إنجليزي في الإيميل
      const mail = {
        type: 'order',
        subject: `طلب جديد ${num} — ${f.name} — ${em(subtotal + ship)}`,
        fields: {
          'رقم الطلب': num,
          'المنتجات': items.map((i) => `${i.name_ar || tx(i, 'name')} × ${i.qty} = ${em(i.qty * i.price)}`).join('\n'),
          'الشحن': em(ship),
          'الإجمالي': em(subtotal + ship),
          'الاسم': f.name, 'الموبايل': phone, 'المحافظة': f.governorate, 'المدينة / المنطقة': f.city, 'العنوان': f.address,
          ...(f.notes ? { 'ملاحظات': f.notes } : {}),
          'طريقة الدفع': 'الدفع عند الاستلام',
        },
      }
      const wa = text()
      // بيتبعت بكل الطرق مع بعض (الإيميل + قاعدة البيانات كرسالة لو الطلب نفسه ما اتسجلش)،
      // ولو كله فشل بيتحفظ على الجهاز ويتبعت لوحده بعدين، والعميل بيشوف زرار الواتساب.
      deliver({ id: `order-${num}`, alreadySaved: saved, mail, db: saved ? null : { name: f.name, phone, message: `🛒 طلب ${num}\n${wa}` } })
        .then((ok) => { if (!ok) setDone((d) => d && { ...d, failed: true }) })
      clear(); try { sessionStorage.removeItem('mt-co') } catch {}
      setDone({ num, phone, wa }); scrollTo(0, 0)
    } catch (ex) {
      console.error('[MT] order failed', ex); setErr(t('err.send'))
    } finally { setBusy(false) }
  }

  if (done) return (
    <div className="done wrap"><div className="done-card">
      <span className="done-ic"><Icon name="check" size={34} /></span>
      <h1>{t('ok.t')}</h1>
      <p className="muted">{t('ok.p', { n: done.num, p: done.phone })}</p>
      {done.failed && CONFIG.WHATSAPP && (
        <div className="done-warn" role="alert">
          <p>{T('checkout.x1')}</p>
          <a className="btn btn-wa" href={waLink(done.wa)} target="_blank" rel="noopener noreferrer">{t('sendWa')}</a>
        </div>
      )}
      {CONFIG.WHATSAPP && <p className="muted done-help">{T('checkout.x2')}<a href={`tel:+${CONFIG.WHATSAPP}`} dir="ltr">{CONFIG.PHONE}</a></p>}
      <div className="done-btns">
        <Link className="btn btn-dark" to="/shop">{t('continue')}</Link>
        {CONFIG.WHATSAPP && <a className="btn btn-wa" href={waLink(ar ? `استفسار عن الطلب ${done.num}` : `About order ${done.num}`)} target="_blank" rel="noopener noreferrer">{T('checkout.x3')}</a>}
      </div>
    </div></div>
  )
  if (!items.length) return (
    <div className="done wrap"><div className="done-card"><img className="done-mark" src="/img/logo-160.webp" alt="" /><h1>{t('co.empty')}</h1><Link className="btn btn-dark" to="/shop">{t('shopNow')}</Link></div></div>
  )
  return (
    <div className="checkout wrap">
      <nav className="crumbs"><Link to="/">{t('home')}</Link><span>/</span><span>{t('co.title')}</span></nav>
      <h1 className="page-title">{t('co.title')}</h1>
      <div className="co-grid">
        <form className="co-form" onSubmit={submit} noValidate>
          <h3>{t('co.info')}</h3>
          <div className="row2">
            <label><span>{t('name')} *</span><input value={f.name || ''} onChange={set('name')} required autoComplete="name" /></label>
            <label><span>{t('phone')} *</span><input value={f.phone || ''} onChange={set('phone')} type="tel" inputMode="numeric" required autoComplete="tel" placeholder="01xxxxxxxxx" /></label>
          </div>
          <div className="row2">
            <label><span>{t('gov')} *</span><select value={f.governorate || ''} onChange={set('governorate')} required><option value="">{t('choose')}</option>{GOVERNORATES.map(([a, e]) => <option key={a} value={a}>{ar ? a : e}</option>)}</select></label>
            <label><span>{t('city')} *</span><input value={f.city || ''} onChange={set('city')} required autoComplete="address-level2" /></label>
          </div>
          <label><span>{t('address')} *</span><input value={f.address || ''} onChange={set('address')} required autoComplete="street-address" /></label>
          <label><span>{t('notes')}</span><textarea value={f.notes || ''} onChange={set('notes')} rows="3" /></label>
          <h3>{t('co.pay')}</h3>
          <div className="pays"><label className="pay-opt"><input type="radio" checked readOnly /><span><Icon name="cash" size={22} /> {t('cod')}</span></label></div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-dark btn-block" disabled={busy}>{busy ? t('placing') : t('place')}</button>
          {CONFIG.WHATSAPP && <button type="button" className="btn btn-wa btn-block" onClick={() => { const er = check(); setErr(er); if (!er) window.open(waLink(text()), '_blank') }}>{t('sendWa')}</button>}
        </form>
        <aside className="co-sum">
          <h3>{t('co.summary')}</h3>
          <ul>{items.map((i) => <li key={i.id}><span className="co-img"><img src={i.image} alt="" /><em>{i.qty}</em></span><span><b>{tx(i, 'name')}</b><small>{money(i.price)}</small></span><span>{money(i.qty * i.price)}</span></li>)}</ul>
          <dl>
            <div><dt>{t('subtotal')}</dt><dd>{money(subtotal)}</dd></div>
            <div><dt>{t('co.shipping')}</dt><dd>{money(ship)}</dd></div>
            <div className="tot"><dt>{t('co.total')}</dt><dd>{money(subtotal + ship)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  )
}
