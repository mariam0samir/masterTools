// سكاشن نسيان — نفس السكاشن اللي كانت في النسخة الأولى، بقت بألوان الـ eshop
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useProducts, useSettings, isCutout, waLink } from '../lib/store'
import { CONFIG } from '../lib/config'
import { sendMessage, canSendInBackground } from '../lib/sendMessage'
import { Icon, Marquee, reducedMotion } from '../components/ui'
import { T } from '../lib/i18n'
import { usePicks } from '../lib/picks'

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
  const every = useProducts()
  const list = usePicks('spotlight') || every.filter((p) => isCutout(p.images?.[0]) && ['fastening', 'kits'].includes(p.category))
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
  { img: '/img/case-red-cut.webp', tk: 'sec.i1', to: '/p/complete-kit-case', k: 'wide' },
]
export function Showcase() {
  const { t, tx, money, lang } = useLang()
  const products = useProducts()
  const picked = usePicks('showcase')
  const slides = picked ? picked.filter((p) => p.images?.[0]).map((p) => ({ img: p.images[0], name: tx(p, 'name'), price: money(p.price), to: `/p/${p.slug}`, k: 'wide' })) : [
    ...products.filter((p) => isCutout(p.images?.[0])).map((p) => ({ img: p.images[0], name: tx(p, 'name'), price: money(p.price), to: `/p/${p.slug}`, k: 'wide' })),
    ...SHOW_EXTRA.map((x) => ({ img: x.img, name: T(x.tk), price: T('sec.x1'), to: x.to, k: x.k })),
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

/* ───────── سكشن السكرول: المنتج بيكبر ويلف والكلام بيتغير ───────── */
export function Story() {
  const { t, lang } = useLang()
  const ref = useRef(null)
  const [step, setStep] = useState(0)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const img = el.querySelector('.story-img')
    let raf = 0, cur = -1, last = -1
    const d = lang === 'ar' ? -1 : 1
    const e = (x) => x * x * (3 - 2 * x)
    const tick = () => {
      raf = 0
      const r = el.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return
      const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)))
      if (Math.abs(p - last) < 0.0005) return
      last = p
      const a = e(Math.min(1, p / 0.45)), b = e(Math.max(0, (p - 0.55) / 0.45))
      // الصورة بتتحرك بـ transform بس (على كارت الشاشة)، والدايرة بـ متغير واحد
      img.style.transform = `translateX(${((12 - 12 * a - 8 * b) * d).toFixed(2)}vw) rotate(${((-16 + 16 * a + 8 * b) * d).toFixed(2)}deg) scale(${(0.62 + 0.38 * a - 0.15 * b).toFixed(4)})`
      el.style.setProperty('--p', p.toFixed(3))
      const s = p < 0.34 ? 0 : p < 0.67 ? 1 : 2
      if (s !== cur) { cur = s; setStep(s) }
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(tick) }
    tick(); addEventListener('scroll', on, { passive: true }); return () => { removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [lang])
  return (
    <section className="story" ref={ref}>
      <div className="story-pin">
        <div className="story-title"><p className="eyebrow">MASTER TOOLS</p><h2 className="sec-title">{t('story.title')}</h2></div>
        <span className="story-ring" />
        <div className="story-img"><img src="/img/red-1200.webp" alt="" loading="lazy" decoding="async" /></div>
        <div className="story-caps">{[1, 2, 3].map((n, k) => <div key={n} className={`story-cap ${step === k ? 'on' : ''}`}><h3>{t(`story.${n}.t`)}</h3><p>{t(`story.${n}.p`)}</p></div>)}</div>
        <div className="story-dots">{[0, 1, 2].map((k) => <i key={k} className={step === k ? 'on' : ''} />)}</div>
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
 const picked = usePicks('gallery')
  // لو اتختارت منتجات: كل صورها بتلف في الشريطين، وكل صورة بتودّي على منتجها
  const imgs = picked ? picked.flatMap((p) => (p.images || []).map((src) => [src, `/p/${p.slug}`])) : null
  let a = [['/img/kit-red-cut.webp'], ['/img/yellow-1200.webp'], ['/img/case-red-cut.webp'], ['/img/bottle-cut.webp'], ['/img/glasses-cut.webp']]
  let b = [['/img/parts2-cut.webp'], ['/img/orange-1200.webp'], ['/img/brush-cut.webp'], ['/img/red-1200.webp'], ['/img/kit-red-cut.webp']]
  if (imgs?.length) { const full = imgs.length < 6 ? [...imgs, ...imgs, ...imgs].slice(0, 6) : imgs; a = full.filter((_, k) => k % 2 === 0); b = full.filter((_, k) => k % 2 === 1) }
  const row = (list) => list.map(([src, to = '/shop'], k) => <Link key={k} to={to} className={`gal-item ${/-(cut|1200)\.webp$/.test(src) ? 'is-cut' : ''}`}><img src={src} alt="" loading="lazy" draggable="false" /></Link>)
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
  const { t, lang, money } = useLang()
  const ar = lang === 'ar'
  const every = useProducts()
  const guns = (usePicks('why') || every.filter((p) => p.category === 'fastening')).filter((p) => p.price > 0)
  const min = guns.length ? Math.min(...guns.map((p) => p.price)) : 0
  const items = [
    ['bag', T('sec.x2'), T('sec.x3')],
    ['shield', t('why.2.t'), T('sec.x4')],
    ['cash', t('why.3.t'), t('why.3.p')],
    ...(min ? [['tag', T('sec.x5'), ar ? `تبدأ من ${money(min)}.` : `From ${money(min)}.`]] : []),
  ]
  return (
    <section className="sec wrap wy">
      <div className="sec-head is-center" data-reveal><h2 className="sec-title">{t('why.title')}</h2></div>
      <ul className="wy-list">
        {items.map(([ic, h, p], k) => (
          <li key={ic} data-reveal style={{ '--i': k }}>
            <span className="wy-ic"><Icon name={ic} size={22} /></span>
            <h3>{h}</h3>
            <p>{p}</p>
          </li>
        ))}
      </ul>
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
const TOPICS = [['price', 'السعر', 'Price'], ['specs', 'المواصفات', 'Specs'], ['delivery', 'التوصيل', 'Delivery'], ['other', 'حاجة تانية', 'Other']]
const FI = {
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  msg: 'M4 5h16v11H8l-4 4V5z',
}
const Fi = ({ d }) => <svg className="hf-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
export function CtaBand() {
  const { t, lang } = useLang()
  const ar = lang === 'ar'
  const [f, setF] = useState({ name: '', phone: '', email: '', message: '' })
  const [topic, setTopic] = useState('price')
  const [state, setState] = useState('') // '' | sending | ok | err
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const send = async (e) => {
    e.preventDefault()
    const phone = f.phone.replace(/\D/g, '')
    if (!f.name.trim() || !f.message.trim()) return setErr(t('err.req'))
    if (!/^01[0125]\d{8}$/.test(phone)) return setErr(t('err.phone'))
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return setErr(T('sec.x6'))
    setErr('')
    const tp = TOPICS.find((x) => x[0] === topic)
    const msg = { name: f.name.trim(), phone, email: f.email.trim(), message: `[${tp[1]}] ${f.message.trim()}`, source: 'home — help form' }
    if (canSendInBackground()) {
      const keep = f; setState('ok'); setF({ name: '', phone: '', email: '', message: '' })
      sendMessage(msg, { background: true }).catch(() => { setF(keep); setState('err') })
      return
    }
    setState('sending')
    try { await sendMessage(msg); setState('ok'); setF({ name: '', phone: '', email: '', message: '' }) } catch { setState('err') }
  }
  const field = (k, label, icon, props = {}) => (
    <label className={`hf-field ${props.as === 'textarea' ? 'is-area' : ''}`}>
      <Fi d={icon} />
      {props.as === 'textarea'
        ? <textarea value={f[k]} onChange={set(k)} placeholder=" " rows="3" required />
        : <input value={f[k]} onChange={set(k)} placeholder=" " {...props} />}
      <span>{label}</span>
    </label>
  )
  return (
    <section className="hf-sec">
      <div className="hf" data-reveal="zoom">
        <div className="hf-side">
          <p className="hf-kicker">MASTER TOOLS</p>
          <h2>{t('cta.title')}</h2>
          <p className="hf-sub">{t('cta.p')}</p>
          <ul className="hf-points">
            <li><Icon name="cash" size={18} />{t('cod')}</li>
            <li><Icon name="truck" size={18} />{t('sv.ship')}</li>
            <li><Icon name="chat" size={18} />{T('sec.x7')}</li>
          </ul>
          {CONFIG.WHATSAPP && <a className="hf-wa" href={waLink('')} target="_blank" rel="noopener noreferrer"><Icon name="chat" size={18} />{t('ct.wa')}</a>}
        </div>
        <div className="hf-main">
          {state === 'ok' ? (
            <div className="hf-done" role="status">
              <svg viewBox="0 0 52 52" width="76" height="76" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
              <h3>{T('sec.x8')}</h3>
              <p>{t('ct.ok')}</p>
              <button type="button" className="hf-again" onClick={() => setState('')}>{T('sec.x9')}</button>
            </div>
          ) : (
            <form className="hf-form" onSubmit={send} noValidate>
              <p className="hf-q">{T('sec.x10')}</p>
              <div className="hf-topics" role="radiogroup" aria-label={T('sec.x11')}>
                {TOPICS.map(([k, a, en]) => <button key={k} type="button" role="radio" aria-checked={topic === k} className={topic === k ? 'on' : ''} onClick={() => setTopic(k)}>{ar ? a : en}</button>)}
              </div>
              <div className="hf-row">
                {field('name', `${t('name')} *`, FI.user, { autoComplete: 'name', required: true })}
                {field('phone', `${t('phone')} *`, FI.phone, { type: 'tel', inputMode: 'numeric', autoComplete: 'tel', dir: 'ltr', required: true })}
              </div>
              {field('email', T('sec.x12'), FI.mail, { type: 'email', autoComplete: 'email', dir: 'ltr' })}
              {field('message', `${t('ct.message')} *`, FI.msg, { as: 'textarea' })}
              {err && <p className="hf-err" role="alert">{err}</p>}
              {state === 'err' && <p className="hf-err" role="alert">{t('ct.err')}</p>}
              <button className="hf-send" disabled={state === 'sending'}>
                <span>{state === 'sending' ? t('ct.sending') : t('ct.send')}</span>
                <i aria-hidden="true">{state === 'sending' ? <b className="hf-spin" /> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}</i>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}

