// «افتح الطقم» — الشنطة الحمرا مقفولة، ومع السكرول بتتفتح والقطع بتطلع منها وتتفرد حواليها
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { usePick1 } from '../lib/picks'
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
  const kit = usePick1('unpack', 'complete-kit-case')
  const sec = useRef(null)
  // الحركة كلها بتتحسب في JS وبتتكتب على كل عنصر مباشرة كـ transform/opacity (بتشتغل على كارت الشاشة من غير ما الصفحة تتحسب من الأول)
  useEffect(() => {
    const el = sec.current; if (!el) return
    const stage = el.querySelector('.up-stage'), box = el.querySelector('.up-case'), closed = el.querySelector('.up-closed'), open = el.querySelector('.up-open'), cta = el.querySelector('.up-cta')
    const items = [...el.querySelectorAll('.up-item')], caps = items.map((f) => f.querySelector('figcaption'))
    let W = 1, H = 1, last = -1, raf = 0, on = false
    const measure = () => { W = stage.clientWidth || 1; H = stage.clientHeight || 1; last = -1 }
    const set = (p) => {
      if (Math.abs(p - last) < 0.0005) return
      last = p
      const o = ease(clamp((p - 0.12) / 0.16)), c = 1 - 0.45 * ease(clamp((p - 0.28) / 0.28))
      box.style.transform = `translate(-50%, -50%) scale(${c.toFixed(4)})`
      closed.style.opacity = (1 - o).toFixed(3); closed.style.transform = `rotate(${(-4 * o).toFixed(2)}deg) scale(${(1 - 0.08 * o).toFixed(4)})`
      open.style.opacity = o.toFixed(3); open.style.transform = `scale(${(0.9 + 0.1 * o).toFixed(4)})`
      items.forEach((f, i) => {
        const it = ITEMS[i], t = ease(clamp((p - 0.3 - i * 0.06) / 0.24))
        f.style.transform = `translate(calc(-50% + ${(it.x * t * W / 100).toFixed(1)}px), calc(-50% + ${(it.y * t * 1.3 * H / 100).toFixed(1)}px)) scale(${(0.2 + 0.8 * t).toFixed(4)}) rotate(${(it.r * t).toFixed(2)}deg)`
        f.style.opacity = Math.min(1, t * 2).toFixed(3)
        caps[i].style.opacity = clamp((t - 0.85) * 7).toFixed(3)
      })
      const end = p > 0.78
      if (end !== on) { on = end; cta.classList.toggle('on', end) }
    }
    measure()
    if (reducedMotion()) { set(1); return }
    const tick = () => { raf = 0; const r = el.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return; set(clamp(-r.top / Math.max(1, r.height - innerHeight))) }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick) }
    const onResize = () => { measure(); onScroll() }
    tick(); addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onResize)
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onResize); cancelAnimationFrame(raf) }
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
            <img className="up-closed" src="/img/case-red-cut.webp" alt="" loading="lazy" decoding="async" />
            <img className="up-open" src="/img/kit-red-cut.webp" alt={T('unpack.x4')} loading="lazy" decoding="async" />
          </div>
          {ITEMS.map((it, i) => (
            <figure key={it.k} className={`up-item up-${it.k}`} style={{ '--w': it.w }}>
              <img src={it.img} alt="" loading="lazy" decoding="async" />
              <figcaption>{T(it.tk)}</figcaption>
            </figure>
          ))}
        </div>
        <div className="up-cta">
          {kit && <span>{money(kit.price)}</span>}
          <Link to="/p/complete-kit-case" className="es-btn">{T('unpack.x5')}</Link>
        </div>
      </div>
    </section>
  )
}
