// «دوّر في الضلمة» — سكشن مطفي، ودايرة نور بتمشي مع الماوس (أو بتتحرك لوحدها على الموبايل) وبتكشف القطع
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { reducedMotion } from '../components/ui'

const ITEMS = [
  { img: '/img/red-1200.webp', ar: 'المسدس الأحمر', en: 'Red tool', x: 14, y: 22, w: 30, r: -12 },
  { img: '/img/yellow-1200.webp', ar: 'المسدس الأصفر', en: 'Yellow tool', x: 58, y: 62, w: 30, r: 10 },
  { img: '/img/glasses-cut.webp', ar: 'نظارة الأمان', en: 'Safety glasses', x: 64, y: 14, w: 20, r: 8 },
  { img: '/img/parts2-cut.webp', ar: 'السوست وقطع الغيار', en: 'Springs and parts', x: 12, y: 64, w: 18, r: -6 },
  { img: '/img/brush-cut.webp', ar: 'فرشاة التنظيف', en: 'Cleaning brush', x: 36, y: 44, w: 20, r: 18 },
  { img: '/img/bottle-cut.webp', ar: 'زجاجة الزيت', en: 'Oil bottle', x: 88, y: 46, w: 4, r: -8 },
  { img: '/img/case-red-cut.webp', ar: 'الشنطة', en: 'The case', x: 84, y: 76, w: 14, r: 4 },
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
    <section className={`dr ${hero ? 'dr-hero' : ''}`} ref={box} aria-label={ar ? 'دوّر في الضلمة' : 'Search in the dark'}>
      <div className="dr-items" aria-hidden="true">
        {ITEMS.map((it, i) => (
          <figure key={i} style={{ left: `${it.x}%`, top: `${it.y}%`, width: `${it.w}%`, '--r': `${it.r}deg` }}>
            <img src={it.img} alt="" loading={hero ? 'eager' : 'lazy'} draggable="false" />
            <figcaption>{it[lang] || it.ar}</figcaption>
          </figure>
        ))}
      </div>
      <div className="dr-dark" aria-hidden="true" />
      <div className="dr-txt">
        <p>{ar ? 'حرّك الماوس' : 'Move your mouse'}</p>
        {hero ? <h1>{ar ? 'دوّر في الضلمة' : 'Search in the dark'}</h1> : <h2>{ar ? 'دوّر في الضلمة' : 'Search in the dark'}</h2>}
        <Link to="/shop" className="es-btn">{ar ? 'شوف كل القطع' : 'See every part'}</Link>
      </div>
    </section>
  )
}
