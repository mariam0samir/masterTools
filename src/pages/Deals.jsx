// «حيطة العروض»: تيكيتات أسعار متعلّقة في عمود معدن — كل تيكيت عرض على منتج
// المنتجات والكلام بيتظبطوا من لوحة التحكم ← العروض والشحن. لو مفيش عروض متظبطة: بيعرض أي منتج عليه خصم. لو مفيش خالص: السكشن بيختفي.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, useProducts, useSettings } from '../lib/store'
import { flyToCart } from '../components/ui'
import '../styles/deals.css'

function left(end, now) {
  if (!end) return null
  const d = new Date(end).getTime() - now
  if (!(d > 0)) return null
  return { d: Math.floor(d / 864e5), h: Math.floor(d / 36e5) % 24, m: Math.floor(d / 6e4) % 60, s: Math.floor(d / 1e3) % 60 }
}

export default function Deals() {
  const { lang, tx, money, t } = useLang()
  const ar = lang === 'ar'
  const all = useProducts()
  const cfg = useSettings().deals || {}
  const { add } = useCart()
  const [now, setNow] = useState(Date.now())
  const [added, setAdded] = useState('')
  const hasTimer = (cfg.items || []).some((x) => x.ends_at)
  useEffect(() => { if (!hasTimer) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [hasTimer])

  const picked = (cfg.items || [])
    .map((x) => ({ ...x, p: all.find((p) => p.slug === x.slug) }))
    .filter((x) => x.p && (!x.ends_at || new Date(x.ends_at).getTime() > now))
  const items = picked.length ? picked : all.filter((p) => p.old_price > p.price).map((p) => ({ slug: p.slug, p }))
  if (cfg.active === false || !items.length) return null

  const buy = (e, p) => { e.preventDefault(); add(p); setAdded(p.slug); setTimeout(() => setAdded(''), 1400); flyToCart(e.currentTarget.closest('.dl-tag')?.querySelector('img')) }
  const n = (x) => String(x).padStart(2, '0')
  return (
    <section className="dl-sec" id="deals">
      <div className="es-wrap">
        <div className="dl-head" data-reveal>
          <p className="dl-k">{cfg[`kicker_${lang}`] || (ar ? 'لفترة محدودة' : 'Limited time')}</p>
          <h2>{cfg[`title_${lang}`] || (ar ? 'حيطة العروض' : 'The deals wall')}</h2>
          {(cfg[`sub_${lang}`] || !cfg.title_ar) && <p className="dl-sub">{cfg[`sub_${lang}`] || (ar ? 'كل تيكيت عليه السعر قبل وبعد، والفرق اللي هتوفّره.' : 'Every tag shows the price before, after, and what you save.')}</p>}
        </div>
      </div>
      <div className="dl-wall">
        <ul className={`dl-tags n${Math.min(items.length, 4)}`}>
          {items.map(({ p, label_ar, label_en, ends_at }, k) => {
            const off = p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0
            const save = p.old_price > p.price ? p.old_price - p.price : 0
            const label = (ar ? label_ar : label_en) || (off ? (ar ? `خصم ${off}%` : `${off}% off`) : (ar ? 'عرض' : 'Deal'))
            const c = left(ends_at, now)
            const out = p.stock != null && p.stock <= 0
            return (
              <li key={p.slug} className="dl-item" style={{ '--i': k, '--tilt': `${[-3, 2.5, -1.5, 3][k % 4]}deg` }} data-reveal>
                <span className="dl-string" aria-hidden="true" />
                <Link to={`/p/${p.slug}`} className="dl-tag">
                  <span className="dl-hole" aria-hidden="true" />
                  <span className="dl-label">{label}</span>
                  <span className="dl-img"><img src={p.images?.[0]} alt="" loading="lazy" /></span>
                  <b className="dl-name">{tx(p, 'name')}</b>
                  <span className="dl-prices">
                    {p.old_price > p.price && <del>{money(p.old_price)}</del>}
                    <strong>{money(p.price)}</strong>
                  </span>
                  {save > 0 && <span className="dl-save">{ar ? `وفّر ${money(save)}` : `Save ${money(save)}`}</span>}
                  {c && (
                    <span className="dl-timer" dir="ltr" aria-label={ar ? 'باقي على العرض' : 'Time left'}>
                      {c.d > 0 && <><i>{c.d}<small>{ar ? 'يوم' : 'd'}</small></i>:</>}<i>{n(c.h)}<small>{ar ? 'ساعة' : 'h'}</small></i>:<i>{n(c.m)}<small>{ar ? 'دقيقة' : 'm'}</small></i>:<i>{n(c.s)}<small>{ar ? 'ثانية' : 's'}</small></i>
                    </span>)}
                  {!out ? <button type="button" className="dl-buy" onClick={(e) => buy(e, p)}>{added === p.slug ? t('added') : t('deal.cta')}</button>
                    : <span className="dl-buy off">{ar ? 'خلص' : 'Sold out'}</span>}
                </Link>
              </li>)
          })}
        </ul>
      </div>
    </section>
  )
}
