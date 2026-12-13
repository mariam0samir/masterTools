// سكاشن نسيان — نفس السكاشن اللي كانت في النسخة الأولى، بقت بألوان الـ eshop
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useProducts, useSettings, isCutout, waLink } from '../lib/store'
import { CONFIG } from '../lib/config'
import { Icon, Marquee, reducedMotion } from '../components/ui'

/* ───────── الجملة الذهبية ───────── */
export function Tagline() {
  const { t } = useLang()
  const words = t('tagline').split(' ')
  return (
    <section className="tagline">
      <h2 data-reveal>{words.map((w, k) => <span key={k} style={{ '--i': k }}>{w}{k < words.length - 1 ? ' ' : ''}</span>)}</h2>
    </section>
  )
}


/* ───────── المنتج المميز (قسم غامق، بيتغير لوحده) ───────── */
export function Spotlight() {
  const { t, tx, lang, money } = useLang()
  const list = useProducts().filter((p) => isCutout(p.images?.[0]) && ['fastening', 'kits'].includes(p.category))
  const [i, setI] = useState(0)
  const [hold, setHold] = useState(false)
  useEffect(() => { if (list.length < 2 || hold || reducedMotion()) return; const tm = setTimeout(() => setI((x) => (x + 1) % list.length), 5000); return () => clearTimeout(tm) }, [list.length, hold, i])
  if (!list.length) return null
  const p = list[i % list.length]
  return (
    <section className="spot" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="spot-bg" key={'bg' + p.slug} style={{ backgroundImage: `url(${p.images[0]})` }} />
      <div className="wrap spot-in">
        <div className="spot-txt" key={'t' + p.slug}>
          <p className="eyebrow">{t('spotEyebrow')}</p>
          <h2>{tx(p, 'name')}</h2>
          <p className="spot-tag">{tx(p, 'desc')}</p>
          <dl className="spot-notes">{(p.specs || []).slice(0, 3).map((s, k) => <div key={k} style={{ '--i': k }}><dt>{s[`k_${lang}`] || s.k_ar}</dt><dd>{s[`v_${lang}`] || s.v_ar}</dd></div>)}</dl>
          <Link to={`/p/${p.slug}`} className="btn btn-gold">{t('discover')} — {money(p.price)}</Link>
        </div>
        <div className="spot-art" data-zoom><span className="spot-ring" /><img key={'i' + p.slug} className="wide" src={p.images[0]} alt={tx(p, 'name')} /></div>
      </div>
      <div className="wrap spot-nav">
        {list.map((x, k) => <button key={x.slug} type="button" className={k === i % list.length ? 'on' : ''} onClick={() => setI(k)}><img src={x.images[0]} alt="" /><span>{tx(x, 'name')}</span>{k === i % list.length && !hold && <i />}</button>)}
      </div>
    </section>
  )
}


/* ───────── شريط العروض الذهبي ───────── */
export function Ticker() {
  const { lang } = useLang()
  const items = useSettings().announcement?.[lang] || []
  if (!items.length) return null
  return <section className="ticker" aria-label="offers"><Marquee speed={30}>{[...items, ...items].map((x, k) => <span key={k}>{x}</span>)}</Marquee></section>
}

/* ───────── سلايدر العرض الغامق (سحب + ماوس + تلقائي) ───────── */
// كل الشرايح صور مقصوصة على خلفية بألوان الموقع (مفيش صور بخلفية كرتون)
const SHOW_EXTRA = [
  { img: '/img/case-red-cut.webp', ar: 'شنطة ماستر تولز', en: 'MASTER TOOLS case', to: '/p/complete-kit-case', k: 'wide' },
]
export function Showcase() {
  const { t, tx, money, lang } = useLang()
  const products = useProducts()
  const slides = [
    ...products.filter((p) => isCutout(p.images?.[0])).map((p) => ({ img: p.images[0], name: tx(p, 'name'), price: money(p.price), to: `/p/${p.slug}`, k: 'wide' })),
    ...SHOW_EXTRA.map((x) => ({ img: x.img, name: x[lang] || x.ar, price: lang === 'ar' ? 'مع الطقم الكامل' : 'With the complete kit', to: x.to, k: x.k })),
  ]
  const track = useRef(null)
  const [prog, setProg] = useState(0)
  const hold = useRef(false)
  const dir = lang === 'ar' ? -1 : 1
  const step = (d) => { const el = track.current; if (!el) return; const w = el.firstElementChild?.offsetWidth || 600; const end = Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 10
    if (d > 0 && end) el.scrollTo({ left: 0, behavior: 'smooth' }); else el.scrollBy({ left: d * (w + 22) * dir, behavior: 'smooth' }) }
  useEffect(() => {
    const el = track.current; if (!el) return
    const on = () => setProg(Math.abs(el.scrollLeft) / Math.max(1, el.scrollWidth - el.clientWidth))
    el.addEventListener('scroll', on, { passive: true })
    // سحب بالماوس
    let down = null
    const pd = (e) => { if (e.pointerType !== 'mouse') return; down = { x: e.clientX, s: el.scrollLeft, moved: false }; hold.current = true }
    const pm = (e) => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 5) { down.moved = true; el.classList.add('dragging') } el.scrollLeft = down.s - dx }
    const pu = () => { if (down?.moved) setTimeout(() => el.classList.remove('dragging'), 0); down = null; hold.current = false }
    el.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu)
    const tm = reducedMotion() ? null : setInterval(() => { if (!hold.current) step(1) }, 4200)
    return () => { el.removeEventListener('scroll', on); el.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); clearInterval(tm) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang])
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    e.currentTarget.style.setProperty('--px', (x - 0.5).toFixed(3)); e.currentTarget.style.setProperty('--py', (y - 0.5).toFixed(3)); e.currentTarget.style.setProperty('--mx', `${x * 100}%`); e.currentTarget.style.setProperty('--my', `${y * 100}%`) }
  const leave = (e) => { e.currentTarget.style.setProperty('--px', 0); e.currentTarget.style.setProperty('--py', 0) }
  return (
    <section className="sec show" onMouseEnter={() => { hold.current = true }} onMouseLeave={() => { hold.current = false }}>
      <div className="wrap sec-head" data-reveal><div><p className="eyebrow">{t('show.eyebrow')}</p><h2 className="sec-title">{t('show.title')}</h2></div></div>
      <div className="show-track" ref={track}>
        {slides.map((x, k) => (
          <article key={k} className={`show-slide is-${x.k}`} onMouseMove={move} onMouseLeave={leave}>
            <img src={x.img} alt={x.name} loading="lazy" draggable="false" />
            <div className="show-cap"><div><b>{x.name}</b><small>{x.price}</small></div><Link to={x.to} className="btn btn-light">{t('show.cta')}</Link></div>
          </article>
        ))}
      </div>
      <div className="show-bar"><i style={{ '--w': `${Math.max(12, prog * 100)}%` }} /></div>
      <div className="show-nav">
        <button type="button" onClick={() => step(-1)} aria-label={t('prev')}><Icon name="chev" size={18} className="flip-x" /></button>
        <button type="button" onClick={() => step(1)} aria-label={t('next')}><Icon name="chev" size={18} /></button>
      </div>
    </section>
  )
}

/* ───────── «كل تفصيلة محسوبة»: الكلام على جنب، والمسدس الأحمر في مسرح لوحده —
   ومع السكرول الكاميرا بتقرّب على الجزء اللي بيتكلم عنه (القبضة ← البوز ← الشعار) ───────── */
const FOCUS = [{ x: 82, y: 62 }, { x: 14, y: 30 }, { x: 55, y: 30 }] // أماكن الأجزاء على صورة red-1200
export function Story() {
  const { t, lang } = useLang()
  const ref = useRef(null)
  const [step, setStep] = useState(-1)
  useEffect(() => {
    const el = ref.current; if (!el) return
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect(); const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)))
      el.style.setProperty('--p', p.toFixed(3))
      setStep(p < 0.12 ? -1 : p < 0.42 ? 0 : p < 0.72 ? 1 : 2)
    }) }
    on(); addEventListener('scroll', on, { passive: true }); return () => { removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [lang])
  const go = (k) => { const el = ref.current; if (!el) return; const top = el.getBoundingClientRect().top + scrollY; const h = el.offsetHeight - innerHeight; scrollTo({ top: top + h * [0.27, 0.57, 0.86][k], behavior: 'smooth' }) }
  const f = FOCUS[Math.max(0, step)]
  return (
    <section className="story" ref={ref}>
      <div className="story-pin">
        <div className="story-side">
          <p className="eyebrow">MASTER TOOLS</p>
          <h2 className="sec-title">{t('story.title')}</h2>
          <ol className="story-list">
            {[1, 2, 3].map((n, k) => (
              <li key={n} className={step === k ? 'on' : ''}>
                <button type="button" onClick={() => go(k)}>
                  <b>{t(`story.${n}.t`)}</b>
                  <span>{t(`story.${n}.p`)}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="story-bar"><i /></div>
        </div>
        <div className="story-stage" aria-hidden="true">
          <div className={`story-box ${step >= 0 ? 'zoom' : ''}`} style={{ '--fx': `${f.x}%`, '--fy': `${f.y}%` }}>
            <img src="/img/red-1200.webp" alt="" loading="lazy" width="1200" height="399" />
            <span className={`story-ring ${step >= 0 ? 'on' : ''}`} key={step} />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ───────── محتويات الطقم (نقط تفاعلية) ───────── */
const SPOTS = [['kit.tool', 62, 54], ['kit.glasses', 57, 64], ['kit.tips', 55, 75], ['kit.bottle', 13, 74], ['kit.brush', 60, 84], ['kit.parts', 22, 79]]
export function Kit() {
  const { t } = useLang()
  const [on, setOn] = useState(0)
  useEffect(() => { if (reducedMotion()) return; const tm = setInterval(() => setOn((x) => (x + 1) % SPOTS.length), 2600); return () => clearInterval(tm) }, [])
  return (
    <section className="sec wrap" id="kit">
      <div className="sec-head" data-reveal><div><h2 className="sec-title">{t('kit.title')}</h2><p>{t('kit.p')}</p></div></div>
      <div className="kit-wrap">
        <div className="kit-img" data-reveal="zoom" data-zoom>
          <div className="kit-zoom"><img src="/img/kit-red-cut.webp" alt="" loading="lazy" width="1200" height="1169" />
          {SPOTS.map(([k, x, y], i) => <button key={k} type="button" className={`hs ${on === i ? 'on' : ''}`} style={{ left: `${x}%`, top: `${y}%` }} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} aria-label={t(k)}>{i + 1}</button>)}</div>
        </div>
        <ol className="kit-list" data-reveal>{SPOTS.map(([k], i) => <li key={k} className={on === i ? 'on' : ''} onMouseEnter={() => setOn(i)}>{t(k)}</li>)}</ol>
      </div>
    </section>
  )
}

/* ───────── معرض صور متحرك (صفين عكس بعض) ───────── */
export function Gallery() {
  const { t } = useLang()
  const a = ['/img/kit-red-cut.webp', '/img/yellow-1200.webp', '/img/case-red-cut.webp', '/img/bottle-cut.webp', '/img/glasses-cut.webp']
  const b = ['/img/parts2-cut.webp', '/img/orange-1200.webp', '/img/brush-cut.webp', '/img/red-1200.webp', '/img/kit-red-cut.webp']
  const row = (list) => list.map((src, k) => <Link key={k} to="/shop" className={`gal-item ${/-(cut|1200)\.webp$/.test(src) ? 'is-cut' : ''}`}><img src={src} alt="" loading="lazy" draggable="false" /></Link>)
  return (
    <section className="sec gal">
      <div className="wrap"><div className="sec-head is-center" data-reveal><h2 className="sec-title">{t('gal.title')}</h2></div></div>
      <Marquee speed={55}>{row(a)}</Marquee>
      <div className="mq rev" style={{ '--mq': '65s' }}><div className="mq-track"><div className="mq-group">{row(b)}</div><div className="mq-group" aria-hidden="true">{row(b)}</div></div></div>
    </section>
  )
}

/* ───────── ليه ماستر تولز ───────── */
export function Why() {
  const { t } = useLang()
  return (
    <section className="sec wrap">
      <div className="sec-head is-center" data-reveal><h2 className="sec-title">{t('why.title')}</h2></div>
      <div className="why">{[['bag', 1], ['shield', 2], ['cash', 3]].map(([ic, n], k) => (
        <div key={n} className="why-c" data-reveal style={{ '--i': k }}><span><Icon name={ic} size={24} /></span><h3>{t(`why.${n}.t`)}</h3><p>{t(`why.${n}.p`)}</p></div>
      ))}</div>
    </section>
  )
}

/* ───────── أسئلة شائعة ───────── */
export function Faq() {
  const { t } = useLang()
  const qs = [['q1', 'a1'], ['q2', 'a2'], ['faq.q3', 'faq.a3'], ['faq.q4', 'faq.a4']]
  return (
    <section className="sec wrap" id="faq">
      <div className="sec-head is-center" data-reveal><h2 className="sec-title">{t('faq.title')}</h2></div>
      <div className="faq" data-reveal>{qs.map(([q, a], k) => <details key={q} open={k === 0}><summary>{t(q)}<Icon name="plus" size={18} /></summary><p>{t(a)}</p></details>)}</div>
    </section>
  )
}

/* ───────── شريط المساعدة ───────── */
export function CtaBand() {
  const { t } = useLang()
  return (
    <section className="wrap" style={{ paddingBottom: 'clamp(48px, 6vw, 88px)' }}>
      <div className="cta-band" data-reveal="zoom">
        <div><h2>{t('cta.title')}</h2><p>{t('cta.p')}</p></div>
        <div className="btns">
          <Link to="/contact" className="btn btn-light">{t('contact')}</Link>
          {CONFIG.WHATSAPP && <a className="btn btn-wa" href={waLink('')} target="_blank" rel="noopener noreferrer">{t('ct.wa')}</a>}
        </div>
      </div>
    </section>
  )
}

