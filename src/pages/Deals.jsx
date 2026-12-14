// «حيطة العروض»: لوح ورشة مخرّم — كل عرض بيتدق عليه «طَق» واحد ورا التاني (زي سلايدر).
// بيقف لما العميل يقف بالماوس، وفيه أسهم وصور صغيرة للتنقل. «تقليل الحركة»: من غير حركة ولا تقليب لوحده.
// المنتجات والكلام بيتظبطوا من لوحة التحكم ← العروض والشحن. لو مفيش: DEFAULT_DEALS + أي منتج عليه خصم.
import { useEffect, useRef, useState } from 'react'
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

/* المنتج متعلّق على الحيطة: المسدس على مسمارين تحت الماسورة، وأي حاجة تانية على مسمار فوق */
function Art({ p }) {
  const { tx } = useLang()
  const gun = p.category === 'fastening' && /-1200\.webp$/.test(p.images?.[0] || '')
  return (
    <Link to={`/p/${p.slug}`} className={`nw-art ${gun ? 'gun' : 'top'}`} aria-label={tx(p, 'name')}>
      <span className="nw-box">
        <img src={p.images?.[0]} alt="" />
        {gun ? <><i className="dl-peg p1" /><i className="dl-peg p2" /><i className="nw-dust d1" /><i className="nw-dust d2" /></> : <><i className="dl-peg p0" /><i className="dl-wire" /><i className="nw-dust d0" /></>}
      </span>
    </Link>
  )
}

/* العروض بتتدق على الحيطة واحد ورا التاني: القديم بيقع، والجديد جاي من قدّام ويتدق «طَق» */
const EVERY = 4800
function Nailed({ items, now, added, buy }) {
  const { lang, tx } = useLang()
  const ar = lang === 'ar'
  const [i, setI] = useState(0)
  const [prev, setPrev] = useState(null)
  const [hold, setHold] = useState(false)
  const [seen, setSeen] = useState(false)
  const [still] = useState(() => reducedMotion())
  const root = useRef(null)
  const n = items.length
  const go = (to) => {
    const j = ((to % n) + n) % n
    if (j === i) return
    setPrev(i); setI(j)
    // الموبايل بيهتز مع الدقة (أندرويد)
    if (!still) setTimeout(() => { try { navigator.vibrate?.([60, 30, 25]) } catch { /* */ } }, 380)
  }
  useEffect(() => { if (prev == null) return; const t = setTimeout(() => setPrev(null), 700); return () => clearTimeout(t) }, [prev, i])
  useEffect(() => {
    const el = root.current; if (!el) return
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 })
    io.observe(el); return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (n < 2 || hold || !seen || still) return
    const t = setTimeout(() => go(i + 1), EVERY)
    return () => clearTimeout(t)
  }, [i, hold, seen, n, still]) // eslint-disable-line react-hooks/exhaustive-deps
  const slide = (k, cls) => (
    <div key={cls === 'drop' ? `d${k}` : `c${k}`} className={`nw-slide ${cls}`} aria-hidden={cls === 'drop' ? 'true' : undefined}>
      <Art p={items[k].p} />
      <div className="nw-tagwrap"><i className="nw-string" /><Tag it={items[k]} now={now} added={added} buy={buy} /></div>
    </div>)
  return (
    <div ref={root} className={`nw${still ? ' still' : ''}${hold ? ' hold' : ''}`} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocusCapture={() => setHold(true)} onBlurCapture={() => setHold(false)}
      aria-roledescription="carousel" aria-label={ar ? 'العروض' : 'Deals'}>
      <div className="nw-stage" key={`shake-${i}`}>
        {prev != null && slide(prev, 'drop')}
        {slide(i, still ? 'rest' : seen || prev != null ? 'hit' : 'wait')}
      </div>
      {n > 1 && (
        <div className="nw-nav">
          <button type="button" className="nw-arrow" onClick={() => go(i + (ar ? 1 : -1))} aria-label={ar ? 'العرض اللي بعده' : 'Previous'}>‹</button>
          <div className="nw-thumbs" role="tablist">{items.map((it, k) => (
            <button key={it.slug} type="button" role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => go(k)} aria-label={tx(it.p, 'name')}>
              <img src={it.p.images?.[0]} alt="" />{k === i && !still && !hold && seen && <span className="nw-timer" style={{ animationDuration: `${EVERY}ms` }} />}
            </button>))}</div>
          <button type="button" className="nw-arrow" onClick={() => go(i + (ar ? -1 : 1))} aria-label={ar ? 'العرض اللي قبله' : 'Next'}>›</button>
        </div>)}
    </div>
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
          <p className="dl-sub">{cfg[`sub_${lang}`] || (ar ? 'كل عرض بيتدق على الحيطة ورا التاني — اختار اللي يعجبك واطلبه.' : 'Each deal gets nailed to the wall, one after another.')}</p>
        </div>
      </div>
      <div className="dl-board">
        <span className="dl-bolt b1" /><span className="dl-bolt b2" /><span className="dl-bolt b3" /><span className="dl-bolt b4" />
        <Nailed items={items} now={now} added={added} buy={buy} />
      </div>
    </section>
  )
}
