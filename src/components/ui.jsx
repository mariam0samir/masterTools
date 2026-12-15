import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, isCutout, useSettings } from '../lib/store'

/* ───────── الأيقونات (نفس مجموعة نسيان) ───────── */
const ICONS = {
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2', mail: 'M3 6h18v12H3zM3 7l9 6 9-6', pin: 'M12 21s-7-6.1-7-11a7 7 0 0114 0c0 4.9-7 11-7 11zM12 8a2 2 0 100 4 2 2 0 000-4z', tag: 'M3 12V4h8l10 10-8 8L3 12zM7.5 8.5h.01', bag: 'M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z', close: 'M6 6l12 12M18 6L6 18', chev: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', menu: 'M4 7h16M4 12h16M4 17h16',
  flip: 'M4 12a8 8 0 0114-5.3M20 12a8 8 0 01-14 5.3M18 3v4h-4M6 21v-4h4', filter: 'M4 6h16M7 12h10M10 18h4',
  truck: 'M3 6h11v9H3zM14 9h4l3 3v3h-7zM7 18a2 2 0 100-4 2 2 0 000 4zM17 18a2 2 0 100-4 2 2 0 000 4z',
  cash: 'M3 7h18v10H3zM12 15a3 3 0 100-6 3 3 0 000 6zM6 10v4M18 10v4', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4',
  chat: 'M4 5h16v11H8l-4 4V5zM8 10h8M8 13h5', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  check: 'M5 12l5 5L20 7', up: 'M12 19V5M6 11l6-6 6 6',
  moon: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z', sun: 'M12 7a5 5 0 100 10 5 5 0 000-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  share: 'M18 8a3 3 0 10-2.8-4M6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
}
export function Icon({ name, size = 20, className = '', fill }) {
  return (
    <svg className={`ic ${className}`} width={size} height={size} viewBox="0 0 24 24" fill={fill || 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] || ''} />
    </svg>
  )
}

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/* ───────── الظهور مع السكرول ───────── */
export function useReveal(deps = []) {
  useEffect(() => {
    const els = [...document.querySelectorAll('[data-reveal]:not(.in)')]
    if (reducedMotion() || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target) } }), { rootMargin: '0px 0px -2% 0px' })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/* ───────── صورة المنتج بتطير للسلة ───────── */
export function flyToCart(img) {
  const target = document.querySelector('#cartBtn')
  if (!img || !target || reducedMotion()) return
  const a = img.getBoundingClientRect(), b = target.getBoundingClientRect()
  const f = img.cloneNode(); f.className = 'fly'
  Object.assign(f.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' })
  document.body.append(f)
  requestAnimationFrame(() => Object.assign(f.style, { left: b.left + 'px', top: b.top + 'px', width: '24px', height: '24px', opacity: '.3' }))
  setTimeout(() => f.remove(), 850)
}

export function Price({ p }) {
  const { money } = useLang()
  return <span className="price">{money(p.price)}{p.old_price ? <> <del>{money(p.old_price)}</del></> : null}</span>
}

/* ───────── كارت المنتج (بيتقلب للصورة التانية — زي نسيان) ───────── */
export function ProductCard({ p, i = 0 }) {
  const { t, tx } = useLang()
  const { add, wish, toggleWish } = useCart()
  const [flip, setFlip] = useState(false)
  const [done, setDone] = useState(false)
  const media = useRef(null)
  const out = p.stock != null && p.stock <= 0
  const off = p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0
  const [front, back] = p.images || []
  const liked = wish.includes(p.id)
  const quick = (e) => {
    e.preventDefault(); add(p); setDone(true); setTimeout(() => setDone(false), 1400)
    flyToCart(media.current?.querySelector('.pc-front'))
  }
  const tilt = (e) => {
    const m = media.current; if (!m || matchMedia('(hover: none)').matches || reducedMotion()) return
    const r = m.getBoundingClientRect()
    m.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -6}deg`)
    m.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 6}deg`)
  }
  const untilt = () => { media.current?.style.setProperty('--rx', '0deg'); media.current?.style.setProperty('--ry', '0deg') }
  return (
    <article className={`pcard ${flip ? 'is-flipped' : ''}`} style={{ '--i': i }} data-reveal onMouseMove={tilt} onMouseLeave={untilt}>
      <Link to={`/p/${p.slug}`} className="pc-media" ref={media} aria-label={tx(p, 'name')}>
        <div className="pc-badges">
          {p.badge === 'new' && <span className="bdg">{t('new')}</span>}
          {off > 0 && <span className="bdg gold" dir="ltr">-{off}%</span>}
          {out && <span className="bdg red">{t('out')}</span>}
        </div>
        <div className="pc-flip">
          <img className={`pc-front ${isCutout(front) ? '' : 'photo'}`} src={front} alt={tx(p, 'name')} loading="lazy" decoding="async"
            style={isCutout(front) ? undefined : { inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'none' }} />
          {back && <img className="pc-back photo" src={back} alt="" loading="lazy" decoding="async" />}
        </div>
        <span className="pc-shine" />
        {!out && <button type="button" className="pc-quick" onClick={quick}>{done ? t('added') : t('addToCart')}</button>}
      </Link>
      <button type="button" className={`pc-wish ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label={t('wishlist')} aria-pressed={liked}>
        <Icon name="heart" size={18} fill={liked ? 'currentColor' : 'none'} />
      </button>
      {back && <button type="button" className="pc-flipbtn" onClick={() => setFlip(!flip)} aria-label={t('flip')}><Icon name="flip" size={16} /></button>}
      <div className="pc-body">
        <p className="pc-fam">{t(['kits', 'safety', 'accessories'].includes(p.category) ? p.category : 'fastening')}</p>
        <h3 className="pc-name"><Link to={`/p/${p.slug}`}>{tx(p, 'name')}</Link></h3>
        <Price p={p} />
      </div>
    </article>
  )
}

/* ───────── شريط متحرك ───────── */
export function Marquee({ children, speed = 40 }) {
  return (
    <div className="mq" style={{ '--mq': `${speed}s` }}>
      <div className="mq-track">
        <div className="mq-group">{children}</div>
        <div className="mq-group" aria-hidden="true">{children}</div>
      </div>
    </div>
  )
}

// SEO لكل صفحة: العنوان والوصف والرابط الأصلي (canonical) وبيانات المشاركة على السوشيال
export const SITE_URL = (import.meta.env.VITE_SITE_URL || (typeof location !== 'undefined' ? location.origin : '')).replace(/\/$/, '')
const setMeta = (attr, key, val) => {
  if (val == null) return
  let m = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.append(m) }
  m.setAttribute('content', val)
}
export function useTitle(title, { desc, image, noindex = false } = {}) {
  // العنوان والوصف اللي اتكتبوا في لوحة التحكم ← «SEO وجوجل» بياخدوا الأولوية
  const seo = useSettings()?.seo || {}
  const path = typeof location !== 'undefined' ? (location.pathname.replace(/\/+$/, '') || '/') : '/'
  const own = path.startsWith('/p/') ? seo.products?.[decodeURIComponent(path.slice(3))] : seo.pages?.[path]
  if (own?.title && title) title = own.title
  if (own?.desc) desc = own.desc
  useEffect(() => {
    if (title) { document.title = title; setMeta('property', 'og:title', title); setMeta('name', 'twitter:title', title) }
    if (desc) { const d = desc.slice(0, 160); setMeta('name', 'description', d); setMeta('property', 'og:description', d); setMeta('name', 'twitter:description', d) }
    if (image) { const abs = new URL(image, SITE_URL + '/').href; setMeta('property', 'og:image', abs); setMeta('name', 'twitter:image', abs) }
    const url = SITE_URL + (location.pathname.replace(/\/+$/, '') || '/')
    setMeta('property', 'og:url', url)
    let c = document.head.querySelector('link[rel="canonical"]')
    if (!c) { c = document.createElement('link'); c.rel = 'canonical'; document.head.append(c) }
    c.href = url
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
  }, [title, desc, image, noindex])
}

// اللوجو: بيودّي على الرئيسية، ولو إنتي فيها أصلًا بيطلع لأول الصفحة
export function goHome(e, pathname) {
  if (pathname === '/' ) { e.preventDefault(); if (location.hash) history.replaceState(null, '', '/'); scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' }) }
}

// النزول لسكشن بالـ id — بيحسب مكانه الحقيقي (من غير تأثير حركات الدخول) وبيجرب كذا مرة لو لسه ما ظهرش
export function scrollToId(id, tries = 12) {
  const el = document.getElementById(id) || (id === 'deals' ? document.getElementById('offer') : null)
  if (!el) { if (tries > 0) setTimeout(() => scrollToId(id, tries - 1), 150); return }
  // العروض: بننزل على الحيطة نفسها (والعنوان يفضل باين فوقها) عشان الحيطة كلها تبان
  const target = (id === 'deals' && el.querySelector('.dl-board')) || el
  let y = 0; for (let e = target; e; e = e.offsetParent) y += e.offsetTop
  const head = (document.querySelector('.esn')?.offsetHeight || 70) + (target !== el ? 70 : 0)
  scrollTo({ top: Math.max(0, y - head - 10), behavior: reducedMotion() ? 'auto' : 'smooth' })
}

// حركة مربوطة بالسكرول بس ناعمة: السكرول بيحدد «الهدف» والحركة بتنزلق له تدريجي (lerp) كل فريم،
// فحتى لو عجلة الماوس بتنط 100 بكسل مرة واحدة، الحركة نفسها بتمشي سموز من غير تقطيع.
// el: السكشن الطويل — draw(p): بترسم الحالة عند p من 0 لـ 1 — k: قد إيه بتلحق السكرول (أصغر = أنعم)
export function useSmoothScrollProgress(ref, draw, deps = [], k = 0.1) {
  useEffect(() => {
    const el = ref.current; if (!el) return
    const target = () => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))) }
    if (reducedMotion()) { draw(target()); const on = () => draw(target()); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on) }
    let cur = target(), raf = 0, near = true
    draw(cur)
    const loop = () => {
      raf = 0
      const t = target(), d = t - cur
      // قريب من الهدف؟ نثبّت ونقف لحد السكرول الجاي (عشان ما نشتغلش على الفاضي)
      if (Math.abs(d) < 0.0004) { if (cur !== t) { cur = t; draw(cur) } return }
      cur += d * k
      draw(cur)
      raf = requestAnimationFrame(loop)
    }
    const kick = () => {
      const r = el.getBoundingClientRect()
      near = r.bottom > -200 && r.top < innerHeight + 200
      if (near && !raf) raf = requestAnimationFrame(loop)
    }
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick)
    return () => { removeEventListener('scroll', kick); removeEventListener('resize', kick); cancelAnimationFrame(raf) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
