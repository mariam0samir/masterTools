// «دوّر في الضلمة» — سكشن مطفي، ودايرة نور بتمشي مع الماوس (أو بتتحرك لوحدها على الموبايل) وبتكشف القطع
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { reducedMotion } from '../components/ui'
import { T } from '../lib/i18n'

const ITEMS = [
  { img: '/img/red-1200.webp', tk: 'dark.i1', x: 14, y: 22, w: 30, r: -12 },
  { img: '/img/yellow-1200.webp', tk: 'dark.i2', x: 58, y: 62, w: 30, r: 10 },
  { img: '/img/glasses-cut.webp', tk: 'dark.i3', x: 64, y: 14, w: 20, r: 8 },
  { img: '/img/parts2-cut.webp', tk: 'dark.i4', x: 12, y: 64, w: 18, r: -6 },
  { img: '/img/brush-cut.webp', tk: 'dark.i5', x: 36, y: 44, w: 20, r: 18 },
  { img: '/img/bottle-cut.webp', tk: 'dark.i6', x: 88, y: 46, w: 4, r: -8 },
  { img: '/img/case-red-cut.webp', tk: 'dark.i7', x: 84, y: 76, w: 14, r: 4 },
]

export default function DarkReveal({ hero = false }) {
  const { lang } = useLang()
  const ar = lang === 'ar'
  const box = useRef(null)
  useEffect(() => {
    const el = box.current; if (!el) return
    let user = false, raf = 0, t0 = performance.now()
    const set = (x, y) => { el.style.setProperty('--mx', `${x}px`); el.style.setProperty('--my', `${y}px`) }
    const move = (e) => { const r = el.getBoundingClientRect(); user = true; set(e.clientX - r.left, e.clientY - r.top) }
    // من غير ماوس: النور بيلف لوحده
    const auto = (t) => {
      if (!user) { const r = el.getBoundingClientRect(); const k = (t - t0) / 1000; set(r.width * (0.5 + 0.36 * Math.sin(k * 0.55)), r.height * (0.52 + 0.3 * Math.sin(k * 0.9 + 1))) }
      raf = requestAnimationFrame(auto)
    }
    if (reducedMotion()) { const r = el.getBoundingClientRect(); set(r.width / 2, r.height / 2) } else raf = requestAnimationFrame(auto)
    const leave = () => { user = false; t0 = performance.now() }
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [])
  return (
    <section className={`dr ${hero ? 'dr-hero' : ''}`} ref={box} aria-label={T('dark.x1')}>
      <div className="dr-items" aria-hidden="true">
        {ITEMS.map((it, i) => (
          <figure key={i} style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}%`, '--r': `${it.r}deg` }}>
            <img src={it.img} alt="" loading={hero ? 'eager' : 'lazy'} draggable="false" />
            <figcaption>{T(it.tk)}</figcaption>
          </figure>
        ))}
      </div>
      <div className="dr-dark" aria-hidden="true" />
      <div className="dr-txt">
        <p>{T('dark.x2')}</p>
        {hero ? <h1>{T('dark.x1')}</h1> : <h2>{T('dark.x1')}</h2>}
        <Link to="/shop" className="es-btn">{T('dark.x3')}</Link>
      </div>
    </section>
  )
}
