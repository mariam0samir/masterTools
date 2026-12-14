// الناف بار — زي الـ eshop: لوجو أحمر، لينكات، روابط سريعة، بحث، سلة، زرار الوضع الليلي
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useTheme } from '../lib/theme'
import { useCart, useProducts } from '../lib/store'
import { Icon, Price, goHome, scrollToId } from './ui'
import { searchProducts, tooShort } from '../lib/search'

function NavSearch({ onDone }) {
  const { t, tx } = useLang()
  const products = useProducts()
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const ready = !tooShort(q)
  const all = useMemo(() => (ready ? searchProducts(products, q, t) : []), [q, products, ready, t])
  const res = all.slice(0, 5)
  const go = (e) => { e.preventDefault(); if (q.trim()) { nav(`/shop?q=${encodeURIComponent(q.trim())}`); onDone() } }
  return (
    <form className="nv-search" onSubmit={go} role="search">
      <Icon name="search" size={18} />
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} aria-label={t('searchTitle')} />
      {ready && (
        <ul aria-live="polite">
          {res.map((p) => <li key={p.slug}><Link to={`/p/${p.slug}`} onClick={onDone}><img src={p.images[0]} alt="" /><b>{tx(p, 'name')}</b><Price p={p} /></Link></li>)}
          {!res.length && <li className="nv-none">{t('search.none')}</li>}
          {all.length > res.length && <li className="nv-all"><button type="submit">{t('search.all', { n: all.length })}</button></li>}
        </ul>
      )}
    </form>
  )
}

const LINKS = [['/', 'home'], ['/shop', 'shop'], ['/#deals', 'offers'], ['/contact', 'contact']]
const QUICK = [['/p/complete-kit-case', 'kits'], ['/shop?cat=fastening', 'fastening'], ['/shop?wish=1', 'wishlist'], ['/checkout', 'checkout']]

export default function Navbar() {
  const { t, toggle, ar } = useLang()
  const { count, setOpen, bump } = useCart()
  const { dark, toggleTheme } = useTheme()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [quick, setQuick] = useState(false)
  const [search, setSearch] = useState(false)
  const [mobile, setMobile] = useState(false)
  useEffect(() => { const on = () => setScrolled(scrollY > 40); on(); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on) }, [])
  useEffect(() => { setQuick(false); setSearch(false); setMobile(false) }, [pathname])
  useEffect(() => { document.body.classList.toggle('no-scroll', mobile) }, [mobile])
  const close = () => { setQuick(false); setSearch(false); setMobile(false) }

  return (
    <header className={`esn ${scrolled ? 'is-scrolled' : ''} ${pathname === '/' && !scrolled && !mobile && !search ? 'is-over' : ''}`}>
      <div className="esn-bar es-wrap">
        <div className="esn-start">
          <Link to="/" className="esn-logo" aria-label="MASTER TOOLS — الرئيسية" onClick={(e) => goHome(e, pathname)}><img src="/img/logo-320.webp" alt="MASTER TOOLS" width="320" height="255" /></Link>
          <nav className="esn-links" aria-label="main">
            {LINKS.map(([to, k]) => <Link key={to} to={to} className={pathname === to ? 'on' : ''} onClick={() => { if (to.includes('#') && location.pathname + location.hash === to) scrollToId(to.split('#')[1]) }}>{t(k)}</Link>)}
            <div className="esn-dd" onMouseEnter={() => setQuick(true)} onMouseLeave={() => setQuick(false)}>
              <button type="button" onClick={() => setQuick(!quick)} aria-expanded={quick}>{t('quickLinks')}<Icon name="down" size={16} className={quick ? 'rot' : ''} /></button>
              <div className={`esn-dd-menu ${quick ? 'open' : ''}`}>{QUICK.map(([to, k]) => <Link key={to} to={to} onClick={close}>{t(k)}</Link>)}</div>
            </div>
          </nav>
        </div>
        <div className="esn-tools">
          <button type="button" className="esn-ico" onClick={() => setSearch(!search)} aria-label={t('searchTitle')} aria-expanded={search}><Icon name="search" size={19} /></button>
          <button type="button" className="esn-ico" id="cartBtn" onClick={() => setOpen(true)} aria-label={t('cart')}><Icon name="bag" size={21} />{count > 0 && <em key={bump} className="bump">{count}</em>}</button>
          <button type="button" className={`esn-switch ${dark ? 'on' : ''}`} onClick={toggleTheme} role="switch" aria-checked={dark} aria-label={t('theme')} title={t('theme')}><i><Icon name={dark ? 'moon' : 'sun'} size={12} /></i></button>
          <button type="button" className="esn-lang" onClick={toggle} aria-label={t('lang')}>{ar ? 'EN' : 'ع'}</button>
          <button type="button" className="esn-ico esn-burger" onClick={() => setMobile(!mobile)} aria-label={t('menu')} aria-expanded={mobile}><Icon name={mobile ? 'close' : 'menu'} size={22} /></button>
        </div>
      </div>
      {search && <div className="esn-search es-wrap"><NavSearch onDone={close} /></div>}
      <div className={`esn-mob ${mobile ? 'open' : ''}`}>
        {LINKS.map(([to, k]) => <Link key={to} to={to} onClick={() => { close(); if (to.includes('#') && location.pathname + location.hash === to) scrollToId(to.split('#')[1]) }}>{t(k)}</Link>)}
        <p>{t('quickLinks')}</p>
        {QUICK.map(([to, k]) => <Link key={to} to={to} className="sub" onClick={close}>{t(k)}</Link>)}
      </div>
    </header>
  )
}
