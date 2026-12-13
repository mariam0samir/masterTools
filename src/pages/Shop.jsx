import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, useProducts } from '../lib/store'
import { Icon, useReveal, useTitle } from '../components/ui'
import ECard from '../components/ECard'

const CATS = [['all', 'shop.all'], ['fastening', 'fastening'], ['kits', 'kits'], ['safety', 'safety'], ['accessories', 'accessories']]

export default function Shop() {
  const { t, lang } = useLang()
  const products = useProducts()
  const { wish } = useCart()
  const [qs, setQs] = useSearchParams()
  const cat = qs.get('cat') || 'all'
  const onlyWish = qs.get('wish') === '1'
  const q = (qs.get('q') || '').trim().toLowerCase()
  const [sort, setSort] = useState('default')
  const [open, setOpen] = useState(false)
  useTitle(`${t('shop.title')} | MASTER TOOLS`, { desc: lang === 'ar' ? 'كل منتجات ماستر تولز: مسدسات تثبيت وأطقم في شنطة ونظارات أمان وقطع غيار وإكسسوارات، بالأسعار. الدفع عند الاستلام.' : 'All MASTER TOOLS products: fastening tools, kits in a case, safety glasses, spare parts and accessories, with prices. Cash on delivery.' })

  const set = (k, v) => { const n = new URLSearchParams(qs); if (v) n.set(k, v); else n.delete(k); setQs(n, { replace: true }) }
  let list = products.filter((p) => (cat === 'all' || p.category === cat) && (!onlyWish || wish.includes(p.id)))
  if (q) list = list.filter((p) => `${p.name_ar} ${p.name_en} ${p.desc_ar} ${p.desc_en}`.toLowerCase().includes(q))
  if (sort === 'low') list = [...list].sort((a, b) => a.price - b.price)
  if (sort === 'high') list = [...list].sort((a, b) => b.price - a.price)
  useReveal([cat, onlyWish, q, sort, list.length])

  return (
    <div className="shop wrap">
      <nav className="crumbs"><Link to="/">{t('home')}</Link><span>/</span><span>{t('shop')}</span></nav>
      <h1 className="page-title">{q ? `“${qs.get('q')}”` : t('shop.title')}</h1>
      <div className="shop-grid">
        <aside className={`filters ${open ? 'is-open' : ''}`}>
          <header><h3>{t('shop.filters')}</h3><button type="button" className="hdr-ico f-close" onClick={() => setOpen(false)} aria-label={t('close')}><Icon name="close" /></button></header>
          <details className="fgroup" open><summary><span>{t('shop.cat')}</span></summary><div>
            {CATS.map(([k, l]) => (
              <label key={k} className="fcheck"><input type="radio" name="cat" checked={cat === k} onChange={() => set('cat', k === 'all' ? '' : k)} /><span>{t(l)}</span>
                <em>{k === 'all' ? products.length : products.filter((p) => p.category === k).length}</em></label>
            ))}
          </div></details>
          <label className="fcheck sw"><input type="checkbox" checked={onlyWish} onChange={(e) => set('wish', e.target.checked ? '1' : '')} /><span>{t('shop.wish')}</span></label>
          <button type="button" className="btn btn-dark f-apply" onClick={() => setOpen(false)}>{t('shop.filters')}</button>
        </aside>
        {open && <div className="drawer-ov is-open" onClick={() => setOpen(false)} />}
        <div>
          <div className="shop-bar">
            <button type="button" className="btn btn-line sm f-open" onClick={() => setOpen(true)}><Icon name="filter" size={16} /> {t('shop.filters')}</button>
            <p>{t('shop.count', { n: list.length })}</p>
            <label className="sort"><span>{t('shop.sort')}</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="default">{t('sort.default')}</option><option value="low">{t('sort.low')}</option><option value="high">{t('sort.high')}</option></select></label>
          </div>
          <div className="es-grid cs-tint shop-cards">
            {list.length ? list.map((p, k) => <ECard key={p.slug} p={p} i={k} />) : <p className="empty" style={{ gridColumn: '1/-1' }}>{t('shop.none')}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
