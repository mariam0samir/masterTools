// «حيطة العروض»: لوح ورشة مخرّم وعليه سلم كهربائي — العروض طالعة عليه ورا بعض لوحدها.
// بيقف لما العميل يقف بالماوس أو يلمس (عشان يقرا ويطلب)، وفيه زرار إيقاف/تشغيل.
// لو الجهاز عامل «تقليل الحركة»: العروض بتظهر متعلّقة على اللوح من غير حركة.
// المنتجات والكلام بيتظبطوا من لوحة التحكم ← العروض والشحن. لو مفيش: DEFAULT_DEALS + أي منتج عليه خصم.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, useProducts, useSettings } from '../lib/store'
import { flyToCart, reducedMotion } from '../components/ui'
import { DEFAULT_DEALS } from '../data/defaults'
import '../styles/deals.css'

function left(end, now) {
  if (!end) return null
  const d = new Date(end).getTime() - now
  if (!(d > 0)) return null
  return { d: Math.floor(d / 864e5), h: Math.floor(d / 36e5) % 24, m: Math.floor(d / 6e4) % 60, s: Math.floor(d / 1e3) % 60 }
}

/* تيكيت العرض (نفسه في السلم وفي الحيطة الثابتة) */
function Tag({ it, now, added, buy, withImg }) {
  const { lang, tx, money, t } = useLang()
  const ar = lang === 'ar'
  const { p, label_ar, label_en, ends_at } = it
  const off = p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0
  const save = p.old_price > p.price ? p.old_price - p.price : 0
  const label = (ar ? label_ar : label_en) || (off ? (ar ? `خصم ${off}%` : `${off}% off`) : (ar ? 'عرض' : 'Deal'))
  const c = left(ends_at, now)
  const out = p.stock != null && p.stock <= 0
  const n = (x) => String(x).padStart(2, '0')
  return (
    <div className="dl-tag">
      <span className="dl-hole" aria-hidden="true" />
      <span className="dl-label">{label}</span>
      {withImg && <Link to={`/p/${p.slug}`} className="dl-timg" tabIndex={-1}><img src={p.images?.[0]} alt="" loading="lazy" /></Link>}
      <Link to={`/p/${p.slug}`} className="dl-name">{tx(p, 'name')}</Link>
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
    </div>
  )
}

/* السلم الكهربائي */
const SPEED = 46 // بكسل في الثانية على السلم
function Escalator({ items, now, added, buy }) {
  const { lang } = useLang()
  const ar = lang === 'ar'
  const box = useRef(null)
  const [g, setG] = useState(null)
  const [paused, setPaused] = useState(false)
  const [hold, setHold] = useState(false)
  // كفاية كروت عشان السلم يبان مليان (بيكرر العروض لو قليلة)
  const lane = items.length ? Array.from({ length: Math.max(items.length, items.length < 3 ? 4 : items.length) }, (_, k) => items[k % items.length]) : []

  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    const calc = () => {
      const W = el.clientWidth, H = el.clientHeight
      const cw = W < 560 ? 178 : 220
      const pad = W < 560 ? 70 : 120
      // نقطة البداية تحت يمين، والنهاية فوق شمال (بيطلع ناحية اتجاه القراية)
      const sx = W + pad, sy = H - 26, ex = -pad, ey = Math.max(H * 0.42, H - 26 - (W + 2 * pad) * 0.30)
      const len = Math.hypot(sx - ex, sy - ey)
      setG({ W, H, cw, sx, sy, ex, ey, len, ang: Math.atan2(sy - ey, sx - ex), T: len / SPEED })
    }
    calc()
    const ro = new ResizeObserver(calc); ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const stop = paused || hold
  return (
    <div className={`esc${stop ? ' stop' : ''}`} ref={box}
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
      onFocusCapture={() => setHold(true)} onBlurCapture={() => setHold(false)}>
      {g && (
        <>
          {/* جسم السلم: الدرج بيتحرك + الإزاز + الدرابزين */}
          <div className="esc-rail" style={{ left: g.ex, top: g.ey, width: g.len, rotate: `${g.ang}rad`, '--stepT': `${28 / SPEED}s` }} aria-hidden="true">
            <span className="esc-glass" />
            <span className="esc-hand" />
            <span className="esc-steps" />
            <span className="esc-skirt" />
          </div>
          <ul className="esc-lane" style={{ '--T': `${g.T}s`, '--dx': `${g.ex - g.sx}px`, '--dy': `${g.ey - g.sy}px` }}>
            {lane.map((it, k) => (
              <li key={k} className="esc-car" style={{ left: g.sx - g.cw / 2, top: g.sy, width: g.cw, animationDelay: `${-(g.T / lane.length) * k}s` }}>
                <Tag it={it} now={now} added={added} buy={buy} withImg />
              </li>))}
          </ul>
          <button type="button" className="esc-btn" onClick={() => setPaused((x) => !x)} aria-pressed={paused}>
            {paused ? (ar ? '▶ شغّلي السلم' : '▶ Play') : (ar ? '❚❚ وقّفي السلم' : '❚❚ Pause')}
          </button>
        </>)}
    </div>
  )
}

/* الحيطة الثابتة (من غير حركة) */
function Wall({ items, now, added, buy }) {
  const { tx } = useLang()
  return (
    <ul className={`dl-grid n${Math.min(items.length, 3)}`}>
      {items.map((it, k) => {
        const { p } = it
        const gun = p.category === 'fastening' && /-1200\.webp$/.test(p.images?.[0] || '')
        return (
          <li key={p.slug} className={`dl-slot ${gun ? 'gun' : 'top'}`} style={{ '--i': k }}>
            <Link to={`/p/${p.slug}`} className="dl-hang" aria-label={tx(p, 'name')}>
              {gun
                ? <span className="dl-gunbox"><img src={p.images?.[0]} alt="" loading="lazy" /><i className="dl-peg p1" /><i className="dl-peg p2" /><i className="dl-string" /></span>
                : <><img src={p.images?.[0]} alt="" loading="lazy" /><i className="dl-peg p0" /><i className="dl-wire" /><i className="dl-string" /></>}
            </Link>
            <Tag it={it} now={now} added={added} buy={buy} />
          </li>)
      })}
    </ul>
  )
}

export default function Deals() {
  const { lang, t } = useLang()
  const ar = lang === 'ar'
  const all = useProducts()
  const cfg = useSettings().deals || {}
  const { add } = useCart()
  const [now, setNow] = useState(Date.now())
  const [added, setAdded] = useState('')
  const [still] = useState(() => typeof window !== 'undefined' && reducedMotion())
  const list = cfg.items?.length ? cfg.items : DEFAULT_DEALS
  const hasTimer = list.some((x) => x.ends_at)
  useEffect(() => { if (!hasTimer) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [hasTimer])

  let items = list.map((x) => ({ ...x, p: all.find((p) => p.slug === x.slug) }))
    .filter((x) => x.p && x.p.active !== false && (!x.ends_at || new Date(x.ends_at).getTime() > now))
  // لو مفيش منتجات متختارة من اللوحة: كمان أي منتج عليه خصم
  if (!cfg.items?.length) all.filter((p) => p.old_price > p.price && !items.some((x) => x.slug === p.slug)).forEach((p) => items.push({ slug: p.slug, p }))
  if (cfg.active === false || !items.length) return null

  const buy = (e, p) => { e.preventDefault(); e.stopPropagation(); add(p); setAdded(p.slug); setTimeout(() => setAdded(''), 1400); flyToCart(e.currentTarget.closest('.dl-tag, .dl-slot')?.querySelector('img')) }
  return (
    <section className="dl-sec" id="deals">
      <div className="es-wrap">
        <div className="dl-head" data-reveal>
          <p className="dl-k">{cfg[`kicker_${lang}`] || (ar ? 'لفترة محدودة' : 'Limited time')}</p>
          <h2>{cfg[`title_${lang}`] || (ar ? 'حيطة العروض' : 'The deals wall')}</h2>
          <p className="dl-sub">{cfg[`sub_${lang}`] || (ar ? 'العروض طالعة على السلم ورا بعض — وقّفي عليها بالماوس أو المسيها عشان تقفي وتطلبي.' : 'Deals ride up the escalator — hover or tap to stop and order.')}</p>
        </div>
      </div>
      <div className="dl-board">
        <span className="dl-bolt b1" /><span className="dl-bolt b2" /><span className="dl-bolt b3" /><span className="dl-bolt b4" />
        {still ? <Wall items={items} now={now} added={added} buy={buy} /> : <Escalator items={items} now={now} added={added} buy={buy} />}
      </div>
    </section>
  )
}
