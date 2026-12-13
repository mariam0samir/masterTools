// الصفحة الرئيسية — نفس ترتيب وتصميم الـ eshop:
// هيرو سلايدر ← كروت ملونة ← المميزات ← بانر العرض الأحمر ← منتجاتنا ← بانر أخضر ← من جوه الشنطة ← شريط اللوجوهات
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, useProducts, useSettings } from '../lib/store'
import { Icon, Marquee, useReveal, useTitle, reducedMotion, flyToCart } from '../components/ui'
import Fasten from './Fasten'
import Unpack from './Unpack'
import Corridor from './Corridor'
import DarkReveal from './DarkReveal'
import Builder from './Builder'
import { HEROES, HeroPicker } from './Heroes'
import { DEFAULT_HERO, DEFAULT_CARD, CARD_STYLES } from '../data/hero'
import { Tagline, Ticker, Showcase, Story, Spotlight, Gallery, Why, CtaBand } from './NesyanSections'

const L = (ar, en) => ({ ar, en })
const pick = (lang, o) => (typeof o === 'string' ? o : o[lang])

/* ───────── أول سكشن: الفيديو بعرض وطول الشاشة (في السكشن ده بس) ───────── */
function VideoIntro() {
  const { lang, t } = useLang()
  const v = useRef(null)
  const [playing, setPlaying] = useState(true)
  useEffect(() => {
    const el = v.current; if (!el) return
    if (reducedMotion()) { el.pause(); setPlaying(false); return }
    // يوقف لما السكشن يخرج من الشاشة عشان السرعة والبطارية
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (playing) el.play().catch(() => {}) } else el.pause() }, { threshold: 0.15 })
    io.observe(el); return () => io.disconnect()
  }, [playing])
  const togglePlay = () => { const el = v.current; if (!el) return; if (el.paused) { el.play().catch(() => {}); setPlaying(true) } else { el.pause(); setPlaying(false) } }
  return (
    <section className="es-intro">
      <video ref={v} autoPlay muted loop playsInline preload="auto" poster="/video/hero-red-poster.jpg" aria-hidden="true">
        <source src="/video/hero-red.webm" type="video/webm" />
        <source src="/video/hero-red.mp4" type="video/mp4" />
      </video>
      <div className="es-wrap es-intro-in">
        <p>MASTER TOOLS</p>
        <h1>{lang === 'ar' ? 'دقة وقوة في كل تثبيت' : 'Precision & Power'}</h1>
        <div className="es-video-btns">
          <Link to="/shop" className="es-btn">{t('shopNow')}</Link>
          <Link to="/p/complete-kit-case" className="es-btn ghost">{lang === 'ar' ? 'شوف الطقم' : 'See the kit'}</Link>
        </div>
      </div>
      <div className="es-video-ctrl">
        <button type="button" onClick={togglePlay} aria-label={playing ? (lang === 'ar' ? 'إيقاف الفيديو' : 'Pause video') : (lang === 'ar' ? 'تشغيل الفيديو' : 'Play video')}>
          {playing ? <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h3v14H7zM14 5h3v14h-3z" /></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z" /></svg>}
        </button>
      </div>
      <a href="#products" className="es-intro-down" aria-label={t('products')}><Icon name="down" size={22} /></a>
    </section>
  )
}

/* ───────── الهيرو ───────── */
const SLIDES = [
  { small: L('ماستر تولز', 'MASTER TOOLS'), title: L('مسدس التثبيت', 'Fastening Tool'), ghost: 'PRECISION', img: ['/img/yellow-1200.webp'], to: '/p/fastening-tool-yellow' },
  { small: L('الإصدار البرتقالي', 'Orange edition'), title: L('جاهز للموقع', 'Site Ready'), ghost: 'POWER', img: ['/img/orange-1200.webp'], to: '/p/fastening-tool-orange' },
  { small: L('الإصدار الأحمر', 'Red edition'), title: L('وصل حديثًا', 'Just Arrived'), ghost: 'MASTER', img: ['/img/red-1200.webp'], to: '/p/fastening-tool-red' },
  { small: L('أصفر، برتقالي أو أحمر', 'Yellow, orange or red'), title: L('اختار لونك', 'Pick Your Colour'), ghost: 'COLOURS', img: ['/img/red-1200.webp', '/img/yellow-1200.webp'], to: '/shop' },
]
function Hero() {
  const { lang, t } = useLang()
  const [i, setI] = useState(0)
  useEffect(() => { if (reducedMotion()) return; const tm = setTimeout(() => setI((x) => (x + 1) % SLIDES.length), 5000); return () => clearTimeout(tm) }, [i])
  const s = SLIDES[i]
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
        <div className="es-dots">{SLIDES.map((_, k) => <button key={k} type="button" className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={String(k + 1)} />)}</div>
      </div>
    </section>
  )
}

/* ───────── المميزات ───────── */
const SERVICES = [
  ['cash', L('الدفع عند الاستلام', 'Cash on delivery'), L('ادفع لما الطلب يوصلك', 'Pay when your order arrives')],
  ['truck', L('شحن لكل المحافظات', 'Nationwide delivery'), L('بنوصل لكل محافظات مصر', 'To every governorate in Egypt')],
  ['chat', L('دعم على واتساب', 'WhatsApp support'), L('اسألنا قبل ما تطلب', 'Ask us before you order')],
  ['shield', L('منتج أصلي', 'Genuine product'), L('من ماستر تولز مباشرة', 'Direct from MASTER TOOLS')],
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
      small={off ? (lang === 'ar' ? `خصم ${off}%` : `${off}% off`) : (lang === 'ar' ? 'عرض خاص' : 'Special offer')}
      big={lang === 'ar' ? ['الطقم', 'الكامل'] : ['MASTER', 'KIT']}
      date={cd ? `${t('deal.ends')} ${cd}` : null}
      kicker={tx(p, 'name')}
      head={offer[`title_${lang}`] || tx(p, 'name')}
      text={offer[`text_${lang}`] || tx(p, 'desc')}
      img="/img/kit-red-cut.webp" to={`/p/${p.slug}`} btn={t('deal.cta')} />
  )
}

/* ───────── منتجاتنا ───────── */
// لون كل منتج — بيستخدمه شكل «خلفية بلون المنتج» والأشكال التانية
const TONE = [['yellow', '#f5c400'], ['red', '#e3262f'], ['orange', '#f57c00'], ['glasses', '#2563eb']]
const toneOf = (slug = '') => (TONE.find(([k]) => slug.includes(k)) || [, '#9ca3af'])[1]
const CAT_KEY = { accessories: 'cat.parts' }

function ECard({ p, i }) {
  const { t, tx, money, lang } = useLang()
  const { add } = useCart()
  const [done, setDone] = useState(false)
  const out = p.stock != null && p.stock <= 0
  const off = p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0
  const src0 = p.images?.[0] || ''
  const cut = /-1200\.webp$/.test(src0)
  const flat = /-cut\.webp$/.test(src0)
  const buy = (e) => { e.preventDefault(); e.stopPropagation(); add(p); setDone(true); setTimeout(() => setDone(false), 1400); flyToCart(e.currentTarget.closest('.es-card')?.querySelector('img')) }
  return (
    <Link to={`/p/${p.slug}`} className="es-card" data-reveal style={{ '--i': i % 4, '--tone': toneOf(p.slug) }}>
      <div className="es-card-img">
        <img src={p.images?.[0]} alt="" loading="lazy" className={cut ? 'cut' : flat ? 'flat' : 'photo'} />
        {off > 0 && <em dir="ltr">-{off}%</em>}
        {p.badge === 'new' && <i className="ec-new">{lang === 'ar' ? 'جديد' : 'New'}</i>}
        {!out && <button type="button" className="es-card-add" onClick={buy}>{done ? t('added') : t('addToCart')}</button>}
      </div>
      <div className="ec-body">
        <small className="ec-cat">{t(CAT_KEY[p.category] || `cat.${p.category}`)}</small>
        <b>{tx(p, 'name')}</b>
        <span className="es-card-price">{money(p.price)}{off > 0 && <del>{money(p.old_price)}</del>}</span>
        {!out && (
          <button type="button" className={`ec-go ${done ? 'ok' : ''}`} onClick={buy} aria-label={t('addToCart')}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{done ? <path d="M5 12l5 5 9-10" /> : <path d="M12 5v14M5 12h14" />}</svg>
          </button>
        )}
      </div>
    </Link>
  )
}
function Products({ cardStyle = 'classic' }) {
  const { t, lang } = useLang()
  const all = useProducts()
  const [tab, setTab] = useState('new')
  const tabs = {
    new: [...all].sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))),
    best: [...all].sort((a, b) => (b.sold || 0) - (a.sold || 0)),
    sale: all.filter((p) => p.old_price > p.price),
  }
  const list = tabs[tab].slice(0, 12)
  useReveal([tab])
  // المنتجات تحت بعض في شبكة، وكل كارت بيظهر بحركة «سحرية» وإنتي نازلة (مش سلايدر)
  return (
    <section className="es-sec es-prod" id="products">
      <div className="es-wrap">
        <div className="es-head" data-reveal><h2>{t('tabs.title')}</h2><p>{lang === 'ar' ? 'اكتشف مجموعتنا' : 'Explore our collection'}</p></div>
        <div className="es-tabs" role="tablist">
          {[['new', 'tabs.new'], ['best', 'tabs.best'], ['sale', 'tabs.sale']].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t(l)}</button>)}
        </div>
        <div className={`es-grid es-magic cs-${cardStyle}`} key={tab + cardStyle}>
          {list.length ? list.map((p, k) => <ECard key={p.slug} p={p} i={k} />) : <p className="empty">{t('tabs.none')}</p>}
        </div>
        <div className="es-center"><Link to="/shop" className="es-btn">{t('viewAll')}</Link></div>
      </div>
    </section>
  )
}

/* ───────── فيديو المسدس الأحمر (في نص الصفحة) ───────── */
function RedVideo() {
  const { lang } = useLang()
  const v = useRef(null)
  const [muted, setMuted] = useState(true)
  useEffect(() => {
    const el = v.current; if (!el) return
    if (reducedMotion()) { el.pause(); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause() }, { threshold: 0.25 })
    io.observe(el); return () => io.disconnect()
  }, [])
  const toggleSound = () => { const el = v.current; if (!el) return; el.muted = !el.muted; setMuted(el.muted); if (!el.muted) el.play().catch(() => {}) }
  return (
    <section className="es-rv">
      <div className="es-rv-media">
        <video ref={v} muted loop playsInline preload="metadata" poster="/video/red-tool-poster.jpg" aria-label={lang === 'ar' ? 'فيديو مسدس التثبيت الأحمر' : 'Red fastening tool video'}>
          <source src="/video/red-tool.webm" type="video/webm" />
          <source src="/video/red-tool.mp4" type="video/mp4" />
        </video>
        <button type="button" className="es-rv-sound" onClick={toggleSound} aria-label={muted ? (lang === 'ar' ? 'شغّل الصوت' : 'Unmute') : (lang === 'ar' ? 'اقفل الصوت' : 'Mute')}>
          {muted ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6" /></svg>
            : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 010 8M19.5 5.5a9 9 0 010 13" /></svg>}
        </button>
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
function useCardChoice() {
  const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
  const canPick = DEV || qs.has('pick')
  const [v, setV] = useState(() => {
    const q = qs.get('cards'); if (q) return q
    if (canPick) { try { const x = localStorage.getItem('mt-cards'); if (x) return x } catch { /* */ } }
    return DEFAULT_CARD
  })
  const choose = (k) => { setV(k); try { localStorage.setItem('mt-cards', k) } catch { /* */ } }
  return [v, choose]
}
function CardPicker({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const pick = (k) => { onChange(k); setOpen(false); document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }) }
  return (
    <div className={`hxp hxp-cards ${open ? 'open' : ''}`}>
      <button type="button" className="hxp-btn" onClick={() => setOpen(!open)} aria-expanded={open}>الكروت: {CARD_STYLES.find(([k]) => k === value)?.[1] || CARD_STYLES[0][1]}</button>
      {open && <ul>{CARD_STYLES.map(([k, l]) => <li key={k}><button type="button" className={k === value ? 'on' : ''} onClick={() => pick(k)}>{l}</button></li>)}</ul>}
    </div>
  )
}

function useHeroChoice() {
  const qs = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams()
  const canPick = DEV || qs.has('pick')
  const [hero, setHero] = useState(() => {
    const q = qs.get('hero'); if (q) return q
    if (canPick) { try { const v = localStorage.getItem('mt-hero'); if (v) return v } catch { /* */ } }
    return DEFAULT_HERO
  })
  const choose = (k) => { setHero(k); try { localStorage.setItem('mt-hero', k) } catch { /* */ } }
  return [hero, choose, canPick]
}

export default function Home() {
  const { t, lang } = useLang()
  const [hero, setHero, canPick] = useHeroChoice()
  const [cardStyle, setCardStyle] = useCardChoice()
  const HeroTop = HEROES[hero]
  useTitle(`MASTER TOOLS | ${t('home')}`)
  const products = useProducts()
  useReveal([lang, products])
  useScrollZoom([lang, products])
  return (
    <div className="es-home">
      {HeroTop ? <HeroTop key={hero} /> : <VideoIntro />}
      <Products cardStyle={CARD_STYLES.some(([k]) => k === cardStyle) ? cardStyle : DEFAULT_CARD} />
      {canPick && <CardPicker value={cardStyle} onChange={setCardStyle} />}
      {canPick && <HeroPicker value={HEROES[hero] ? hero : 'video'} onChange={setHero} />}
      <Ticker />
      <Hero />
      <Services />
      <Corridor />
      <Tagline />
      <OfferBanner />
      <Showcase />
      <RedVideo />
      <Fasten />
      <Story />
      <Unpack />
      <Builder />
      <Spotlight />
      <DarkReveal />
      <Gallery />
      <Why />
      <CtaBand />
      <Brands />
    </div>
  )
}
