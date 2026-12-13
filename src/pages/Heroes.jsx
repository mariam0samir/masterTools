// ═══════════════ 7 أفكار للهيدر (أول سكشن في الهوم) ═══════════════
// كلهم بالصور المقصوصة + كود، مفيش فيديو، فبيفضلوا حادين على أي شاشة.
// اختيار الهيدر: من ملف src/data/hero.js — وفي وضع التطوير فيه زرار «الهيدر» تحت عشان تقلّبي بينهم.
import DarkReveal from './DarkReveal'
import '../styles/heroes.css'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useProducts } from '../lib/store'
import { reducedMotion } from '../components/ui'

const clamp = (x) => Math.min(1, Math.max(0, x))

// بيحط --hp (من 0 لـ 1) على السكشن على حسب السكرول
function useHeroProgress(ref, span = 1) {
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (reducedMotion()) { el.style.setProperty('--hp', '0'); return }
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect()
      const total = span === 'pin' ? Math.max(1, r.height - innerHeight) : r.height * span
      el.style.setProperty('--hp', clamp(-r.top / total).toFixed(3))
    }) }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [ref, span])
}

function Buttons({ to2 = '/p/complete-kit-case', label2 }) {
  const { lang, t } = useLang()
  return (
    <div className="hx-btns">
      <Link to="/shop" className="es-btn">{t('shopNow')}</Link>
      <Link to={to2} className="es-btn ghost">{label2 || (lang === 'ar' ? 'شوف الطقم' : 'See the kit')}</Link>
    </div>
  )
}
const TITLE = { ar: 'دقة وقوة في كل تثبيت', en: 'Precision & Power' }

/* ───── ١. المسدس العملاق: الاسم بيتكتب حرف حرف، والمسدس بيصغر ويلف مع السكرول ───── */
export function HeroGiant() {
  const { lang } = useLang()
  const ref = useRef(null)
  useHeroProgress(ref, 1)
  const word = (w, o) => w.split('').map((c, i) => <span key={i} style={{ '--i': i + o }}>{c}</span>)
  return (
    <section className="hx hx-giant" ref={ref}>
      <div className="hx-giant-word" aria-hidden="true" dir="ltr"><div>{word('MASTER', 0)}</div><div>{word('TOOLS', 6)}</div></div>
      <div className="hx-giant-gun"><img src="/img/red-1200.webp" alt="" fetchPriority="high" /></div>
      <div className="hx-copy es-wrap">
        <p className="hx-kicker">MASTER TOOLS</p>
        <h1>{TITLE[lang]}</h1>
        <Buttons />
      </div>
    </section>
  )
}

/* ───── ٢. سلايدر الألوان بشاشة كاملة: الخلفية بتاخد لون المسدس، والمسدس داخل طاير ───── */
const COLORS = [
  { slug: 'fastening-tool-yellow', word: 'YELLOW', ar: 'المسدس الأصفر', en: 'The yellow tool', bg: 'radial-gradient(ellipse at 60% 45%, #ffe27a, #f2b705 75%)', ink: '#1c1603' },
  { slug: 'fastening-tool-orange', word: 'ORANGE', ar: 'المسدس البرتقالي', en: 'The orange tool', bg: 'radial-gradient(ellipse at 60% 45%, #ffb26b, #ea580c 75%)', ink: '#1f0d02' },
  { slug: 'fastening-tool-red', word: 'RED', ar: 'المسدس الأحمر', en: 'The red tool', bg: 'radial-gradient(ellipse at 60% 45%, #ff6b74, #c81e28 75%)', ink: '#fff' },
]
export function HeroColors() {
  const { lang, tx, money } = useLang()
  const all = useProducts()
  const list = COLORS.map((c) => ({ ...c, p: all.find((x) => x.slug === c.slug) })).filter((c) => c.p)
  const [i, setI] = useState(0)
  const n = list.length || 1
  useEffect(() => { if (reducedMotion() || n < 2) return; const t = setTimeout(() => setI((x) => (x + 1) % n), 5200); return () => clearTimeout(t) }, [i, n])
  const touch = useRef(0)
  if (!list.length) return null
  const s = list[i % n]
  return (
    <section className="hx hx-colors" style={{ '--ink': s.ink }} onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) setI((x) => (x + (d < 0 ? 1 : -1) + n) % n) }}>
      {list.map((c, k) => <div key={c.slug} className={`hx-colors-bg ${k === i ? 'on' : ''}`} style={{ background: c.bg }} aria-hidden="true" />)}
      <span className="hx-colors-word" key={`w${i}`} aria-hidden="true" dir="ltr">{s.word}</span>
      <div className="hx-colors-in es-wrap">
        <div className="hx-colors-txt" key={`t${i}`}>
          <p className="hx-kicker">{`0${i + 1} / 0${n}`}</p>
          <h1>{lang === 'ar' ? s.ar : s.en}</h1>
          <p className="hx-price">{money(s.p.price)}</p>
          <Buttons to2={`/p/${s.slug}`} label2={lang === 'ar' ? 'شوف المسدس' : 'See the tool'} />
        </div>
        <div className="hx-colors-gun" key={`g${i}`}><img src={s.p.images?.[0]} alt={tx(s.p, 'name')} fetchPriority={i ? 'low' : 'high'} /></div>
      </div>
      <div className="hx-dots">{list.map((c, k) => <button key={c.slug} type="button" className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={lang === 'ar' ? c.ar : c.en}><i style={{ background: c.bg }} /></button>)}</div>
    </section>
  )
}

/* ───── ٣. الشنطة بتتفتح لوحدها أول ما الصفحة تفتح، والقطع بتطلع وتتفرد ───── */
const CASE_ITEMS = [
  { img: '/img/red-1200.webp', x: -30, y: -18, w: 28, r: -10 },
  { img: '/img/glasses-cut.webp', x: 30, y: -20, w: 20, r: 8 },
  { img: '/img/parts2-cut.webp', x: -31, y: 20, w: 17, r: 6 },
  { img: '/img/brush-cut.webp', x: 30, y: 22, w: 20, r: -12 },
  { img: '/img/bottle-cut.webp', x: 20, y: 2, w: 4, r: 8 },
]
export function HeroCase() {
  const { lang, money } = useLang()
  const kit = useProducts().find((p) => p.slug === 'complete-kit-case')
  const [run, setRun] = useState(0)
  return (
    <section className="hx hx-case" key={run}>
      <div className="hx-case-stage" aria-hidden="true">
        <div className="hx-case-box">
          <img className="hx-case-closed" src="/img/case-red-cut.webp" alt="" fetchPriority="high" />
          <img className="hx-case-open" src="/img/kit-red-cut.webp" alt="" />
        </div>
        {CASE_ITEMS.map((it, k) => (
          <img key={k} className="hx-case-item" src={it.img} alt="" style={{ '--x': it.x, '--y': it.y, '--w': it.w, '--r': `${it.r}deg`, '--k': k }} />
        ))}
      </div>
      <div className="hx-copy hx-case-copy es-wrap">
        <p className="hx-kicker">MASTER TOOLS</p>
        <h1>{lang === 'ar' ? 'كل اللي تحتاجه في شنطة واحدة' : 'Everything you need in one case'}</h1>
        <div className="hx-btns">
          <Link to="/p/complete-kit-case" className="es-btn">{lang === 'ar' ? 'اطلب الطقم الكامل' : 'Order the complete kit'}{kit ? ` — ${money(kit.price)}` : ''}</Link>
          <button type="button" className="es-btn ghost" onClick={() => setRun((x) => x + 1)}>{lang === 'ar' ? 'افتحها تاني' : 'Open it again'}</button>
        </div>
      </div>
    </section>
  )
}

/* ───── ٤. طبقات بتتحرك مع الماوس (إحساس 3D) — وعلى الموبايل بتتحرك لوحدها ───── */
const LAYERS = [
  { img: '/img/yellow-1200.webp', x: 80, y: 24, w: 24, d: -0.4, r: 18, cls: 'far' },
  { img: '/img/parts2-cut.webp', x: 88, y: 76, w: 14, d: 1.4, r: -8 },
  { img: '/img/glasses-cut.webp', x: 64, y: 82, w: 18, d: 1.1, r: 10 },
  { img: '/img/brush-cut.webp', x: 30, y: 22, w: 18, d: 0.7, r: -24 },
  { img: '/img/bottle-cut.webp', x: 94, y: 48, w: 3.6, d: 1.7, r: -10 },
  { img: '/img/red-1200.webp', x: 60, y: 46, w: 50, d: 0.9, r: -12, cls: 'main' },
]
export function HeroParallax() {
  const { lang } = useLang()
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    let user = false, raf = 0, t0 = performance.now(), tx = 0, ty = 0, cx = 0, cy = 0
    const move = (e) => { const r = el.getBoundingClientRect(); user = true; tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2 }
    const leave = () => { user = false; t0 = performance.now() }
    const tick = (t) => {
      if (!user) { const k = (t - t0) / 1000; tx = Math.sin(k * 0.6) * 0.6; ty = Math.sin(k * 0.9) * 0.4 }
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08
      el.style.setProperty('--px', cx.toFixed(3)); el.style.setProperty('--py', cy.toFixed(3))
      raf = requestAnimationFrame(tick)
    }
    if (!reducedMotion()) raf = requestAnimationFrame(tick)
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [])
  return (
    <section className="hx hx-par" ref={ref}>
      <span className="hx-par-word" aria-hidden="true" dir="ltr">MASTER</span>
      {LAYERS.map((l, k) => (
        <img key={k} className={`hx-par-l ${l.cls || ''}`} src={l.img} alt="" aria-hidden="true" fetchPriority={l.cls === 'main' ? 'high' : 'low'}
          style={{ '--lx': l.x, top: `${l.y}%`, width: `${l.w}%`, '--d': l.d, '--r': `${l.r}deg`, '--k': k }} />
      ))}
      <div className="hx-copy es-wrap">
        <p className="hx-kicker">MASTER TOOLS</p>
        <h1>{TITLE[lang]}</h1>
        <Buttons />
      </div>
    </section>
  )
}

/* ───── ٥. الشاشة المقسومة: نص أسود فيه الكلام، ونص أحمر فيه المسدس متدلّي ومتمرجح ───── */
export function HeroSplit() {
  const { lang } = useLang()
  const all = useProducts()
  const dots = [['fastening-tool-yellow', '#f5c400'], ['fastening-tool-orange', '#f97316'], ['fastening-tool-red', '#e11d2a']].filter(([s]) => all.some((p) => p.slug === s))
  return (
    <section className="hx hx-split">
      <div className="hx-split-dark">
        <div className="hx-split-copy">
          <p className="hx-kicker">MASTER TOOLS</p>
          <h1>{TITLE[lang]}</h1>
          <p className="hx-sub">{lang === 'ar' ? 'مسدس تثبيت بتلات ألوان، ولوحده أو في طقم كامل بشنطة.' : 'A fastening tool in three colours — on its own or as a complete kit in a case.'}</p>
          <Buttons />
          <div className="hx-split-dots">
            {dots.map(([s, c]) => <Link key={s} to={`/p/${s}`} style={{ background: c }} aria-label={s} />)}
          </div>
        </div>
      </div>
      <div className="hx-split-red" aria-hidden="true">
        <div className="hx-split-hang"><i /><div className="hx-split-gun"><img src="/img/red-1200.webp" alt="" fetchPriority="high" /></div></div>
        <span className="hx-split-word" dir="ltr">POWER</span>
      </div>
    </section>
  )
}

/* ───── ٦. «طَق»: المسدس بينزل يدق مسمار، الشاشة تتهز، والعنوان يطلع من مكان الدقة ───── */
export function HeroTak() {
  const { lang } = useLang()
  const ref = useRef(null)
  const [run, setRun] = useState(0)
  const [hit, setHit] = useState(false)
  useEffect(() => {
    setHit(false)
    if (reducedMotion()) { setHit(true); return }
    const t = setTimeout(() => {
      setHit(true)
      const el = ref.current; if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake') }
    }, 780)
    return () => clearTimeout(t)
  }, [run])
  return (
    <section className={`hx hx-tak ${hit ? 'hit' : ''}`} ref={ref} key={run}>
      <div className="hx-tak-gun" aria-hidden="true"><img src="/img/red-1200.webp" alt="" fetchPriority="high" /></div>
      <div className="hx-tak-slab" aria-hidden="true">
        {hit && (
          <>
            <span className="fx-nail" style={{ left: '50%' }}>
              <svg viewBox="0 0 40 120" width="30" height="90"><path className="fx-shaft" d="M17 10h6v92l-3 14-3-14z" /><rect className="fx-headp" x="4" y="2" width="32" height="9" rx="2" /></svg>
              <svg className="fx-crack" viewBox="0 0 120 40" width="120" height="40"><path d="M60 4 L40 14 L30 12 M60 4 L78 16 L92 13 M60 4 L57 22 L64 30 M60 4 L22 6 M60 4 L100 7" /></svg>
            </span>
            <span className="fx-burst" style={{ left: '50%' }}>
              {Array.from({ length: 26 }, (_, i) => {
                const a = (-Math.PI * (0.06 + 0.88 * (i / 25))) + (Math.random() - 0.5) * 0.3
                const d = 60 + Math.random() * 140
                return <i key={i} className={i % 3 === 0 ? 'spark' : 'dust'} style={{ '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d}px`, '--s': (0.7 + Math.random()).toFixed(2) }} />
              })}
            </span>
          </>
        )}
      </div>
      <div className="hx-tak-copy">
        <p className="hx-kicker">MASTER TOOLS</p>
        <h1>{lang === 'ar' ? 'ثبّتها في ثانية' : 'Fix it in a second'}</h1>
        <div className="hx-btns">
          <Link to="/shop" className="es-btn">{lang === 'ar' ? 'تسوّق الآن' : 'Shop now'}</Link>
          <button type="button" className="es-btn ghost" onClick={() => setRun((x) => x + 1)}>{lang === 'ar' ? 'دقّها تاني' : 'Again'}</button>
        </div>
      </div>
    </section>
  )
}

/* ───── ٧. الكلام الضخم: «PRECISION & POWER» مليانة بصورة المسدس، ومع السكرول بتكبر وتفتح على الصورة ───── */
export function HeroWord() {
  const { lang } = useLang()
  const ref = useRef(null)
  useHeroProgress(ref, 'pin')
  return (
    <section className="hx-word" ref={ref} style={{ '--photo': "url('/img/hero-yellow.webp')" }}>
      <div className="hx hx-word-pin">
        <div className="hx-word-photo" aria-hidden="true" />
        <div className="hx-word-txt" aria-hidden="true" dir="ltr"><span>PRECISION</span><span>&amp; POWER</span></div>
        <p className="hx-word-hint" aria-hidden="true">{lang === 'ar' ? 'انزلي لتحت' : 'Scroll'}</p>
        <div className="hx-copy es-wrap hx-word-copy">
          <p className="hx-kicker">MASTER TOOLS</p>
          <h1>{TITLE[lang]}</h1>
          <Buttons />
        </div>
      </div>
    </section>
  )
}

export const HERO_LIST = [
  ['video', 'الفيديو'],
  ['torch', 'الكشاف في الضلمة'],
  ['giant', '١. المسدس العملاق'],
  ['colors', '٢. سلايدر الألوان'],
  ['case', '٣. الشنطة بتتفتح'],
  ['parallax', '٤. طبقات 3D مع الماوس'],
  ['split', '٥. الشاشة المقسومة'],
  ['tak', '٦. «طَق» دق المسمار'],
  ['word', '٧. الكلام الضخم'],
]
export const HEROES = { torch: () => <DarkReveal hero />, giant: HeroGiant, colors: HeroColors, case: HeroCase, parallax: HeroParallax, split: HeroSplit, tak: HeroTak, word: HeroWord }

/* زرار «الهيدر» عشان تقلّبي بين الأفكار — بيظهر في وضع التطوير (npm run dev) أو لو اللينك فيه ?pick */
export function HeroPicker({ value, onChange }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`hxp ${open ? 'open' : ''}`}>
      <button type="button" className="hxp-btn" onClick={() => setOpen(!open)} aria-expanded={open}>الهيدر: {HERO_LIST.find(([k]) => k === value)?.[1]}</button>
      {open && (
        <ul>
          {HERO_LIST.map(([k, l]) => <li key={k}><button type="button" className={k === value ? 'on' : ''} onClick={() => { onChange(k); setOpen(false); scrollTo(0, 0) }}>{l}</button></li>)}
        </ul>
      )}
    </div>
  )
}
