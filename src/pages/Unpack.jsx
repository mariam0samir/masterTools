// «افتح الطقم» — الشنطة الحمرا مقفولة، ومع السكرول بتتفتح والقطع بتطلع منها وتتفرد حواليها
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useProducts } from '../lib/store'
import { reducedMotion } from '../components/ui'
import { T } from '../lib/i18n'

const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => 1 - Math.pow(1 - x, 3)
// كل قطعة: الصورة، مكانها النهائي (نسبة من المسرح)، لفّتها، عرضها
const ITEMS = [
  { k: 'gun', img: '/img/red-1200.webp', tk: 'unpack.i1', x: -31, y: -20, r: -8, w: 30 },
  { k: 'glasses', img: '/img/glasses-cut.webp', tk: 'unpack.i2', x: 31, y: -22, r: 6, w: 22 },
  { k: 'parts', img: '/img/parts2-cut.webp', tk: 'unpack.i3', x: -30, y: 23, r: 5, w: 20 },
  { k: 'brush', img: '/img/brush-cut.webp', tk: 'unpack.i4', x: 30, y: 25, r: -10, w: 22 },
  { k: 'bottle', img: '/img/bottle-cut.webp', tk: 'unpack.i5', x: 21, y: 6, r: 8, w: 4 },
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
    <section className="up" ref={sec} aria-label={T('unpack.x1')}>
      <div className="up-pin">
        <div className="up-head es-wrap">
          <p>{T('unpack.x2')}</p>
          <h2>{T('unpack.x3')}</h2>
        </div>
        <div className="up-stage">
          <div className="up-case">
            <img className="up-closed" src="/img/case-red-cut.webp" alt="" loading="lazy" />
            <img className="up-open" src="/img/kit-red-cut.webp" alt={T('unpack.x4')} loading="lazy" />
          </div>
          {ITEMS.map((it, i) => (
            <figure key={it.k} className={`up-item up-${it.k}`} style={{ '--t': `var(--t${i})`, '--x': it.x, '--y': it.y, '--r': `${it.r}deg`, '--w': it.w }}>
              <img src={it.img} alt="" loading="lazy" />
              <figcaption>{T(it.tk)}</figcaption>
            </figure>
          ))}
        </div>
        <div className={`up-cta ${end ? 'on' : ''}`}>
          {kit && <span>{money(kit.price)}</span>}
          <Link to="/p/complete-kit-case" className="es-btn">{T('unpack.x5')}</Link>
        </div>
      </div>
    </section>
  )
}
