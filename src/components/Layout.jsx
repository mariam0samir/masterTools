import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, useSettings } from '../lib/store'
import { CONFIG } from '../lib/config'
import { Icon, reducedMotion, goHome, scrollToId } from './ui'
import Navbar from './Navbar'
import Cursor from './Cursor'
import { startOutbox } from '../lib/delivery'
import { T } from '../lib/i18n'
import '../styles/sitebg.css'

const WA_SVG = <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z" /></svg>

/* ───────── السلة ───────── */
function CartDrawer() {
  const { t, tx, money } = useLang()
  const { items, open, setOpen, setQty, remove, subtotal } = useCart()
  const nav = useNavigate()
  useEffect(() => { document.body.classList.toggle('no-scroll-cart', open) }, [open])
  useEffect(() => { const k = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [setOpen])
  const go = (to) => { setOpen(false); nav(to) }
  return (
    <>
      <div className={`drawer-ov ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`cart ${open ? 'is-open' : ''}`} aria-hidden={!open} aria-label={t('cart')}>
        <header className="cart-head"><h3>{t('cart')}</h3><button type="button" className="hdr-ico" onClick={() => setOpen(false)} aria-label={t('close')}><Icon name="close" /></button></header>
        {!items.length ? (
          <div className="cart-empty"><img src="/img/logo-160.webp" alt="" /><h4>{t('emptyCart')}</h4><p>{t('emptyCartText')}</p><button type="button" className="btn btn-dark" onClick={() => go('/shop')}>{t('shopNow')}</button></div>
        ) : (
          <>
            <div className="ship-bar"><p>{t('shipNote')}</p></div>
            <ul className="cart-list">
              {items.map((it) => (
                <li key={it.id}>
                  <Link to={`/p/${it.slug}`} onClick={() => setOpen(false)} className="cart-img"><img src={it.image} alt="" /></Link>
                  <div className="cart-info"><b>{tx(it, 'name')}</b><small>{money(it.price)}</small>
                    <div className="stepper sm"><button type="button" onClick={() => setQty(it.id, it.qty - 1)} aria-label="-"><Icon name="minus" size={14} /></button><span>{it.qty}</span><button type="button" onClick={() => setQty(it.id, it.qty + 1)} aria-label="+"><Icon name="plus" size={14} /></button></div>
                  </div>
                  <div className="cart-end"><span>{money(it.qty * it.price)}</span><button type="button" className="link-btn" onClick={() => remove(it.id)}>{t('remove')}</button></div>
                </li>
              ))}
            </ul>
            <footer className="cart-foot">
              <div className="cart-sum"><span>{t('subtotal')}</span><b>{money(subtotal)}</b></div>
              <button type="button" className="btn btn-dark btn-block" onClick={() => go('/checkout')}>{t('checkout')}</button>
              <button type="button" className="link-btn" onClick={() => setOpen(false)}>{t('continue')}</button>
            </footer>
          </>
        )}
      </aside>
    </>
  )
}

/* ───────── الفوتر (زي الـ eshop) ───────── */
// أيقونات السوشيال (بتظهر بس لو اللينك متكتب في لوحة التحكم ← بيانات التواصل)
const SOCIAL = {
  facebook: 'M14 8h3V4h-3a4 4 0 00-4 4v2H8v4h2v8h4v-8h3l1-4h-4V8z',
  instagram: 'M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zm5 5a4 4 0 100 8 4 4 0 000-8zm5.5-1.5h.01',
  tiktok: 'M14 3v11.5a3.5 3.5 0 11-3.5-3.5M14 3c.5 2.5 2.5 4.5 5 5',
  youtube: 'M3 8.5A3.5 3.5 0 016.5 5h11A3.5 3.5 0 0121 8.5v7a3.5 3.5 0 01-3.5 3.5h-11A3.5 3.5 0 013 15.5v-7zM10 9v6l5-3-5-3z',
}
export function Socials() {
  const c = useSettings().contact || {}
  const list = Object.keys(SOCIAL).filter((k) => c[k])
  if (!list.length) return null
  return (
    <div className="esf-social">{list.map((k) => (
      <a key={k} href={c[k]} target="_blank" rel="noopener noreferrer" aria-label={k}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={SOCIAL[k]} /></svg>
      </a>))}
    </div>
  )
}

function Footer() {
  const { t, ar, lang } = useLang()
  const wa = CONFIG.WHATSAPP
  const c = useSettings().contact || {}
  return (
    <>
      <footer className="esf" id="contact">
        <div className="es-wrap esf-grid">
          <div className="esf-brand"><Link to="/" className="esn-logo" onClick={(e) => goHome(e, location.pathname)}><img src="/img/logo-320.webp" alt="MASTER TOOLS" width="320" height="255" loading="lazy" /></Link><p>{t('ftr.about')}</p><Socials /></div>
          <div><h4>{T('footer.x1')}</h4><ul><li><Link to="/">{t('home')}</Link></li><li><Link to="/shop">{t('shop')}</Link></li><li><Link to="/#deals" onClick={() => location.pathname === '/' && location.hash === '#deals' && scrollToId('deals')}>{t('offers')}</Link></li><li><Link to="/contact">{t('contact')}</Link></li></ul></div>
          <div><h4>{t('quickLinks')}</h4><ul><li><Link to="/p/complete-kit-case">{t('kits')}</Link></li><li><Link to="/shop?cat=fastening">{t('fastening')}</Link></li><li><Link to="/shop?wish=1">{t('wishlist')}</Link></li><li><Link to="/checkout">{t('checkout')}</Link></li></ul></div>
          <div><h4>{t('contact')}</h4><ul className="esf-contact">
            <li><Icon name="truck" size={17} /><span>{t('sv.ship')}</span></li>
            {wa ? <li><Icon name="phone" size={17} /><a href={`https://wa.me/${wa}`} dir="ltr">{CONFIG.PHONE}</a></li> : <li><Icon name="chat" size={17} /><Link to="/contact">{t('sv.wa')}</Link></li>}
            {c.email && <li><Icon name="mail" size={17} /><a href={`mailto:${c.email}`} dir="ltr">{c.email}</a></li>}
            {(c[`address_${lang}`] || c.address_ar) && <li><Icon name="pin" size={17} />{c.maps ? <a href={c.maps} target="_blank" rel="noopener noreferrer">{c[`address_${lang}`] || c.address_ar}</a> : <span>{c[`address_${lang}`] || c.address_ar}</span>}</li>}
            {(c[`hours_${lang}`] || c.hours_ar) && <li><Icon name="clock" size={17} /><span>{c[`hours_${lang}`] || c.hours_ar}</span></li>}
          </ul></div>
        </div>
        <div className="es-wrap esf-bottom"><p>© {new Date().getFullYear()} MASTER TOOLS. {t('ftr.rights')}.</p></div>
      </footer>
      {wa && <a className="wa-float" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">{WA_SVG}</a>}
    </>
  )
}

function ToTop() {
  const { t } = useLang()
  const [on, setOn] = useState(false)
  useEffect(() => { const f = () => setOn(scrollY > 700); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  return <button type="button" className={`totop ${on ? 'is-on' : ''}`} onClick={() => scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })} aria-label={t('totop')}><Icon name="up" /></button>
}

export default function Layout() {
  const { pathname, hash } = useLocation()
  // أي طلب/رسالة ما اتبعتش (النت كان قاطع مثلًا) بيتبعت لوحده دلوقتي
  useEffect(() => { startOutbox() }, [])
  useEffect(() => {
    if (hash) { setTimeout(() => scrollToId(hash.slice(1)), 80); return }
    scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <>
      <Navbar />
      <div className="site-bg" data-bg="none" aria-hidden="true"><i /></div>
      <main id="main" className={`page ${pathname === '/' ? 'is-home' : 'is-inner'}`} key={pathname}><Outlet /></main>
      <Footer />
      <CartDrawer />
      <ToTop />
      <Cursor />
    </>
  )
}
