// الصفحة الرئيسية — نفس ترتيب وتصميم الـ eshop:
// هيرو سلايدر ← كروت ملونة ← المميزات ← بانر العرض الأحمر ← منتجاتنا ← بانر أخضر ← من جوه الشنطة ← شريط اللوجوهات
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, useProducts, useSettings } from '../lib/store'
import { Icon, Marquee, useReveal, useTitle, reducedMotion, flyToCart } from '../components/ui'
import Fasten from './Fasten'
import Unpack from './Unpack'
import Cartoon from './Cartoon'
import Deals from './Deals'
import { usePicks } from '../lib/picks'
import { DEFAULT_HERO, orderSections } from '../data/hero'
import ECard from '../components/ECard'
import { Tagline, Ticker, Showcase, Story, Spotlight, Gallery, Why, CtaBand } from './NesyanSections'
import { T } from '../lib/i18n'
import { DICT } from '../lib/dict'
import '../styles/hold.css'
import '../styles/motion.css'

// النصوص بقت مفاتيح في dict (بتتعدّل من لوحة التحكم) — pick بيرجّع النص، أو الكلمة زي ما هي لو مش مفتاح
const pick = (lang, o) => (typeof o === 'string' ? (o in DICT.ar ? T(o) : o) : o[lang])

/* ───────── أول سكشن: الفيديو بعرض وطول الشاشة (في السكشن ده بس) ───────── */
/* الشاشة المقسومة بتظهر مكان الفيديو لحد ما يحمّل ويشتغل، وبعدين بتختفي بهدوء */
function SplitHold({ state }) {
  const { lang, t } = useLang()
  const all = useProducts()
  const dots = [['fastening-tool-yellow', '#f5c400'], ['fastening-tool-orange', '#f97316'], ['fastening-tool-red', '#e11d2a']].filter(([s]) => all.some((p) => p.slug === s))
  return (
    <div className={`vh${state === 'out' ? ' out' : ''}`}>
      <div className="vh-dark">
        <div className="vh-copy">
          <p className="vh-kicker">MASTER TOOLS</p>
          <p className="vh-title" aria-hidden="true">{T('home.x1')}</p>
          <p className="vh-sub">{lang === 'ar' ? 'مسدس تثبيت بتلات ألوان، ولوحده أو في طقم كامل بشنطة.' : 'A fastening tool in three colours — on its own or as a complete kit in a case.'}</p>
          <div className="vh-btns">
            <Link to="/shop" className="es-btn">{t('shopNow')}</Link>
            <Link to="/p/complete-kit-case" className="es-btn ghost">{T('home.x2')}</Link>
          </div>
          {dots.length > 0 && <div className="vh-dots">{dots.map(([s, c]) => <Link key={s} to={`/p/${s}`} style={{ background: c }} aria-label={s} />)}</div>}
        </div>
      </div>
      <div className="vh-red" aria-hidden="true">
        <div className="vh-hang"><i /><div className="vh-gun"><img src="/img/red-1200.webp" alt="" fetchPriority="high" /></div></div>
        <span className="vh-word" dir="ltr">POWER</span>
      </div>
    </div>
  )
}

function VideoIntro() {
  const { lang, t } = useLang()
  const v = useRef(null)
  const [playing, setPlaying] = useState(true)
  // 'on' = الشاشة المقسومة ظاهرة، 'out' = بتختفي، 'off' = الفيديو لوحده
  const [hold, setHold] = useState('on')
  const born = useRef(Date.now())
  const ready = () => setHold((h) => {
    if (h !== 'on') return h
    // لو الفيديو كان جاهز على طول (متخزن) ما نعملش وميض
    if (Date.now() - born.current < 250) return 'off'
    setTimeout(() => setHold('off'), 700)
    return 'out'
  })
  useEffect(() => { const el = v.current; if (el && el.readyState >= 3 && (!el.paused || reducedMotion())) ready() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = v.current; if (!el) return
    if (reducedMotion()) { el.pause(); setPlaying(false); return }
    // يوقف لما السكشن يخرج من الشاشة عشان السرعة والبطارية
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (playing) el.play().catch(() => {}) } else el.pause() }, { threshold: 0.15 })
    io.observe(el); return () => io.disconnect()
  }, [playing])
  const hs = useSettings().home || {}
  const togglePlay = () => { const el = v.current; if (!el) return; if (el.paused) { el.play().catch(() => {}); setPlaying(true) } else { el.pause(); setPlaying(false) } }
  return (
    <section className="es-intro" style={{ '--poster': `url("${hs.poster_url || '/video/hero-poster.jpg'}")` }}>
      <video key={hs.video_url || 'default'} ref={v} autoPlay muted loop playsInline preload="auto" poster={hs.poster_url || '/video/hero-poster.jpg'} aria-hidden="true"
        onPlaying={ready} onLoadedData={() => reducedMotion() && ready()}>
        {hs.video_url ? <source src={hs.video_url} /> : <><source src="/video/hero.webm" type="video/webm" /><source src="/video/hero.mp4" type="video/mp4" /></>}
      </video>
      <div className="es-wrap es-intro-in">
        <p>MASTER TOOLS</p>
        <h1>{T('home.x1')}</h1>
        <div className="es-video-btns">
          <Link to="/shop" className="es-btn">{t('shopNow')}</Link>
          <Link to="/p/complete-kit-case" className="es-btn ghost">{T('home.x2')}</Link>
        </div>
      </div>
      <div className="es-video-ctrl">
        <button type="button" onClick={togglePlay} aria-label={playing ? T('home.x3') : T('home.x4')}>
          {playing ? <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3v14H7zM14 5h3v14h-3z" /></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z" /></svg>}
        </button>
      </div>
      <a href="#products" className="es-intro-down" aria-label={t('products')}><Icon name="down" size={22} /></a>
      {hold !== 'off' && <SplitHold state={hold} />}
    </section>
  )
}

/* ───────── الهيرو ───────── */
const SLIDES = [
  { small: 'home.l1', title: 'home.l2', ghost: 'PRECISION', img: ['/img/yellow-1200.webp'], to: '/p/fastening-tool-yellow' },
  { small: 'home.l3', title: 'home.l4', ghost: 'POWER', img: ['/img/orange-1200.webp'], to: '/p/fastening-tool-orange' },
  { small: 'home.l5', title: 'home.l6', ghost: 'MASTER', img: ['/img/red-1200.webp'], to: '/p/fastening-tool-red' },
  { small: 'home.l7', title: 'home.l8', ghost: 'COLOURS', img: ['/img/red-1200.webp', '/img/yellow-1200.webp'], to: '/shop' },
]
const GHOST = ['PRECISION', 'POWER', 'MASTER', 'TOOLS']
function Hero() {
  const { lang, t, tx } = useLang()
  const picked = usePicks('hero')
  // لو اتختارت منتجات من لوحة التحكم، كل منتج شريحة باسمه وصورته
  const slides = picked ? picked.map((p, k) => ({ small: t(p.category === 'accessories' ? 'cat.parts' : `cat.${p.category}`), title: tx(p, 'name'), ghost: GHOST[k % GHOST.length], img: [p.images?.[0]].filter(Boolean), to: `/p/${p.slug}` })) : SLIDES
  const [i, setI] = useState(0)
  useEffect(() => { if (reducedMotion()) return; const tm = setTimeout(() => setI((x) => (x + 1) % slides.length), 5000); return () => clearTimeout(tm) }, [i, slides.length])
  const s = slides[i % slides.length]
  return (
    <section className="es-hero-sec">
      <div className="es-hero" aria-roledescription="carousel">
        <div className="es-hero-in es-wrap" key={i}>
          <div className="es-hero-txt">
            <p className="es-hero-small">{pick(lang, s.small)}</p>
            <h2 className="es-hero-title">{pick(lang, s.title)}</h2>
            <span className="es-hero-ghost" aria-hidden="true" dir="ltr">{s.ghost}</span>
            <Link to={s.to} className="es-btn">{t('shopNow')}</Link>
          </div>
          <div className={`es-hero-img ${s.img.length > 1 ? 'duo' : ''}`}>
            {s.img.map((src, k) => <img key={k} src={src} alt="" width="1200" height="470" fetchPriority={i === 0 ? 'high' : 'low'} />)}
          </div>
        </div>
        <div className="es-dots">{slides.map((_, k) => <button key={k} type="button" className={k === i % slides.length ? 'on' : ''} onClick={() => setI(k)} aria-label={String(k + 1)} />)}</div>
      </div>
    </section>
  )
}

/* ───────── المميزات ───────── */
const SERVICES = [
  ['cash', 'home.l9', 'home.l10'],
  ['truck', 'home.l11', 'home.l12'],
  ['chat', 'home.l13', 'home.l14'],
  ['shield', 'home.l15', 'home.l16'],
]
function Services() {
  const { lang } = useLang()
  return (
    <section className="es-wrap es-serv">
      {SERVICES.map(([ic, a, b], k) => (
        <div key={ic} className="es-serv-i" data-reveal style={{ '--i': k }}>
          <Icon name={ic} size={30} />
          <div><b>{pick(lang, a)}</b><small>{pick(lang, b)}</small></div>
        </div>
      ))}
    </section>
  )
}

/* ───────── بانر العرض (أحمر / أخضر) ───────── */
function Banner({ tone, id, small, big, date, kicker, head, text, img, to, btn }) {
  // الحركة زي الـ eshop: البانر يطلع الأول، بعده الكلام الشمال، بعده الصورة، وآخر حاجة الكلام اليمين
  return (
    <section className="es-wrap" id={id}>
      <div className={`es-banner ${tone}`} data-reveal="zoom">
        <div className="es-bn-a" data-reveal style={{ transitionDelay: '300ms' }}>
          <small>{small}</small>
          <strong>{big.map((l, k) => <span key={k}>{l}</span>)}</strong>
          {date && <span className="es-bn-date">{date}</span>}
        </div>
        <div className="es-bn-img" data-reveal="fade" data-zoom style={{ transitionDelay: '500ms' }}><img src={img} alt="" loading="lazy" /></div>
        <div className="es-bn-b">
          <small data-reveal style={{ transitionDelay: '600ms' }}>{kicker}</small>
          <b data-reveal style={{ transitionDelay: '700ms' }}>{head}</b>
          <p data-reveal style={{ transitionDelay: '900ms' }}>{text}</p>
          <span data-reveal style={{ transitionDelay: '1000ms' }}><Link to={to} className="es-btn white">{btn}</Link></span>
        </div>
      </div>
    </section>
  )
}
function useCountdown(end) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { if (!end) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [end])
  if (!end) return null
  const d = Math.max(0, new Date(end).getTime() - now)
  const p = (n) => String(n).padStart(2, '0')
  return `${Math.floor(d / 864e5)}d ${p(Math.floor(d / 36e5) % 24)}:${p(Math.floor(d / 6e4) % 60)}:${p(Math.floor(d / 1e3) % 60)}`
}
function OfferBanner() {
  const { lang, tx, t } = useLang()
  const all = useProducts()
  const offer = useSettings().offer || {}
  const p = all.find((x) => x.slug === offer.product_slug) || all.find((x) => x.old_price > x.price) || all[0]
  const off = p && p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0
  const cd = useCountdown(offer.ends_at)
  if (offer.active === false || !p) return null
  return (
    <Banner tone="red" id="offer"
      small={off ? (lang === 'ar' ? `خصم ${off}%` : `${off}% off`) : T('home.x5')}
      big={lang === 'ar' ? ['الطقم', 'الكامل'] : ['MASTER', 'KIT']}
      date={cd ? `${t('deal.ends')} ${cd}` : null}
      kicker={tx(p, 'name')}
      head={offer[`title_${lang}`] || tx(p, 'name')}
      text={offer[`text_${lang}`] || tx(p, 'desc')}
      img="/img/kit-red-cut.webp" to={`/p/${p.slug}`} btn={t('deal.cta')} />
  )
}

/* ───────── منتجاتنا ───────── */
function Products() {
  const { t, lang } = useLang()
  const every = useProducts()
  const all = usePicks('products') || every
  const [tab, setTab] = useState('all')
  const tabs = {
    all: all === every ? [...all].sort((a, b) => (a.sort ?? 99) - (b.sort ?? 99)) : all,
    new: [...all].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))),
    best: [...all].sort((a, b) => (b.sold || 0) - (a.sold || 0)),
    sale: all.filter((p) => p.old_price > p.price),
  }
  const list = tab === 'all' ? tabs.all : tabs[tab].slice(0, 12)
  useReveal([tab])
  // المنتجات تحت بعض في شبكة، وكل كارت بيظهر بحركة «سحرية» وإنتي نازلة (مش سلايدر)
  return (
    <section className="es-sec es-prod" id="products">
      <div className="es-wrap">
        <div className="es-head" data-reveal><h2>{t('tabs.title')}</h2><p>{T('home.x6')}</p></div>
        <div className="es-tabs" role="tablist">
          {[['all', 'tabs.all'], ['new', 'tabs.new'], ['best', 'tabs.best'], ['sale', 'tabs.sale']].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t(l)}</button>)}
        </div>
        <div className="es-grid es-magic cs-tint" key={tab}>
          {list.length ? list.map((p, k) => <ECard key={p.slug} p={p} i={k} />) : <p className="empty">{t('tabs.none')}</p>}
        </div>
        <div className="es-center"><Link to="/shop" className="es-btn">{t('viewAll')}</Link></div>
      </div>
    </section>
  )
}

/* ───────── شريط اللوجوهات ───────── */
function Brands() {
  const items = ['MASTER TOOLS', 'PRECISION & POWER', 'MASTER TOOLS', 'PRECISION & POWER']
  return (
    <section className="es-brands" aria-hidden="true">
      <Marquee speed={36}>
        {items.map((x, k) => <span key={k} className="es-brand"><img src="/img/logo-160.webp" alt="" loading="lazy" /><b>{x}</b></span>)}
      </Marquee>
    </section>
  )
}

/* حركة السكرول: الصور اللي عليها data-zoom بتعمل زوم أوت وهي داخلة الشاشة */
function useScrollZoom(deps) {
  useEffect(() => {
    if (reducedMotion()) return
    const els = [...document.querySelectorAll('[data-zoom]')]
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const h = innerHeight
      for (const el of els) {
        const r = el.getBoundingClientRect()
        if (r.bottom < -100 || r.top > h + 100) continue
        const p = Math.min(1, Math.max(0, (h - r.top) / (h * 0.85)))
        el.style.setProperty('--zp', p.toFixed(3))
      }
    }) }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

// الهيدر: ?hero=... في اللينك، أو اللي اخترتيه من زرار «الهيدر» (في وضع التطوير)، أو DEFAULT_HERO
const DEV = !!(import.meta.env && import.meta.env.DEV)
// أقسام الصفحة الرئيسية بالترتيب (الأسماء في data/hero.js) — أي قسم ممكن يتخفي من لوحة التحكم
const SECTION_COMP = { products: Products, deals: Deals, ticker: Ticker, hero: Hero, services: Services, tagline: Tagline, offer: OfferBanner, cartoon: Cartoon, showcase: Showcase, fasten: Fasten, story: Story, unpack: Unpack, spotlight: Spotlight, gallery: Gallery, why: Why, cta: CtaBand, brands: Brands }

/* ───────── دخول كل سكشن مع السكرول ───────── */
// نوع الدخول لكل سكشن — السكاشن اللي فيها حركة سكرول خاصة بيها (متثبتة) مالهاش دخول عشان ما تتلخبطش
const FX = { products: 'zoom', ticker: 'fade', hero: 'zoom', services: 'rise', deals: 'tilt', tagline: 'wipe', offer: 'zoom', cartoon: 'wipe', showcase: 'rise', spotlight: 'zoom', gallery: 'tilt', why: 'rise', cta: 'zoom', brands: 'fade' }
function SX({ k, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current; if (!el || !FX[k]) return
    if (typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline: view()')) return
    if (!('IntersectionObserver' in window) || reducedMotion()) { el.classList.add('in'); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { rootMargin: '0px 0px -12% 0px' })
    io.observe(el); return () => io.disconnect()
  }, [k])
  return <div ref={ref} className="sx" data-fx={FX[k] || undefined}>{children}</div>
}

function useHeroChoice() {
  const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
  const canPick = DEV || qs.has('pick')
  const [picked, setPicked] = useState(() => {
    const q = qs.get('hero'); if (q) return q
    if (canPick) { try { const v = localStorage.getItem('mt-hero3'); if (v) return v } catch { /* */ } }
    return null
  })
  // الهيدر اللي اتختار من لوحة التحكم ← الصفحة الرئيسية، وإلا اللي في data/hero.js
  const fromAdmin = useSettings().home?.hero
  const choose = (k) => { setPicked(k); try { localStorage.setItem('mt-hero3', k) } catch { /* */ } }
  return [picked || fromAdmin || DEFAULT_HERO, choose, canPick]
}

export default function Home() {
  const { t, lang } = useLang()
  const [hero, setHero, canPick] = useHeroChoice()
  // أفكار الهيدر التانية بتتحمّل بس لو محتاجينها — عشان الصفحة تفتح أسرع
  const [hx, setHx] = useState(null)
  useEffect(() => { if ((hero !== 'video' || canPick) && !hx) import('./Heroes').then(setHx) }, [hero, canPick, hx])
  const HeroTop = hx?.HEROES[hero]
  const waiting = hero !== 'video' && !hx
  useTitle(T('home.x7'), { desc: T('home.x8'), image: '/img/og.jpg' })
  const products = useProducts()
  const home = useSettings().home || {}
  const hidden = home.hidden || []
  const order = orderSections(home.order)
  useReveal([lang, products, hidden.length, order.join()])
  useScrollZoom([lang, products])
  return (
    <div className="es-home">
      {waiting ? <div className="hx-wait" aria-hidden="true" /> : HeroTop ? <HeroTop key={hero} /> : <VideoIntro />}
      {canPick && hx && <hx.HeroPicker value={hx.HEROES[hero] ? hero : 'video'} onChange={setHero} />}
      {typeof document !== 'undefined' && createPortal(<div className="sx-bar" aria-hidden="true" />, document.body)}
      {order.filter((k) => !hidden.includes(k) && SECTION_COMP[k]).map((k) => { const C = SECTION_COMP[k]; return <SX key={k} k={k}><C /></SX> })}
    </div>
  )
}
