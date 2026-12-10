// «افتح الطقم» — الشنطة الحمرا مقفولة، ومع السكرول بتتفتح والقطع بتطلع منها وتتفرد حواليها
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useProducts } from '../lib/store'
import { reducedMotion } from '../components/ui'

const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => 1 - Math.pow(1 - x, 3)
// كل قطعة: الصورة، مكانها النهائي (نسبة من المسرح)، لفّتها، عرضها
const ITEMS = [
  { k: 'gun', img: '/img/red-1200.webp', ar: 'المسدس', en: 'The tool', x: -31, y: -20, r: -8, w: 30 },
  { k: 'glasses', img: '/img/glasses-cut.webp', ar: 'نظارة الأمان', en: 'Safety glasses', x: 31, y: -22, r: 6, w: 22 },
  { k: 'parts', img: '/img/parts2-cut.webp', ar: 'السوست وقطع الغيار', en: 'Springs and spare parts', x: -30, y: 23, r: 5, w: 20 },
  { k: 'brush', img: '/img/brush-cut.webp', ar: 'فرشاة التنظيف', en: 'Cleaning brush', x: 30, y: 25, r: -10, w: 22 },
  { k: 'bottle', img: '/img/bottle-cut.webp', ar: 'زجاجة الزيت', en: 'Oil bottle', x: 21, y: 6, r: 8, w: 4 },
]

export default function Unpack() {
  const { lang, money } = useLang()
  const ar = lang === 'ar'
  const kit = useProducts().find((p) => p.slug === 'complete-kit-case')
  const sec = useRef(null)
  const [end, setEnd] = useState(false)
  useEffect(() => {
    const el = sec.current; if (!el) return
    const set = (p) => {
      el.style.setProperty('--open', ease(clamp((p - 0.16) / 0.16)).toFixed(3))
      el.style.setProperty('--case', (1 - 0.45 * ease(clamp((p - 0.34) / 0.3))).toFixed(3))
      ITEMS.forEach((_, i) => el.style.setProperty(`--t${i}`, ease(clamp((p - 0.36 - i * 0.07) / 0.26)).toFixed(3)))
      setEnd(p > 0.82)
    }
    if (reducedMotion()) { set(1); return }
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect()
      set(clamp(-r.top / Math.max(1, r.height - innerHeight)))
    }) }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])
  return (
    <section className="up" ref={sec} aria-label={ar ? 'افتح الطقم' : 'Open the kit'}>
      <div className="up-pin">
        <div className="up-head es-wrap">
          <p>{ar ? 'الطقم الكامل' : 'The complete kit'}</p>
          <h2>{ar ? 'افتح الشنطة… وشوف اللي جواها' : 'Open the case… see what’s inside'}</h2>
        </div>
        <div className="up-stage">
          <div className="up-case">
            <img className="up-closed" src="/img/case-red-cut.webp" alt="" loading="lazy" />
            <img className="up-open" src="/img/kit-red-cut.webp" alt={ar ? 'الطقم الكامل في الشنطة' : 'The complete kit in its case'} loading="lazy" />
          </div>
          {ITEMS.map((it, i) => (
            <figure key={it.k} className={`up-item up-${it.k}`} style={{ '--t': `var(--t${i})`, '--x': it.x, '--y': it.y, '--r': `${it.r}deg`, '--w': it.w }}>
              <img src={it.img} alt="" loading="lazy" />
              <figcaption>{it[lang] || it.ar}</figcaption>
            </figure>
          ))}
        </div>
        <div className={`up-cta ${end ? 'on' : ''}`}>
          {kit && <span>{money(kit.price)}</span>}
          <Link to="/p/complete-kit-case" className="es-btn">{ar ? 'اطلب الطقم الكامل' : 'Order the complete kit'}</Link>
        </div>
      </div>
    </section>
  )
}
