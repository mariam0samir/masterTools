// كشافات هيدر الفيديو — 6 أشكال (للاختيار):
// cone: شعاع من فوق — search: كشاف بيدوّر وبعدين يقف على المسدس — mouse: كشاف ماشي مع الماوس
// stage: تلات كشافات مسرح — scan: شعاع بيمسح المسدس — lamp: لمبة ورشة متعلّقة بتتمرجح
import { useEffect, useRef } from 'react'
import { reducedMotion } from '../components/ui'
import '../styles/spot.css'

export const SPOTS = ['cone', 'search', 'mouse', 'stage', 'scan', 'lamp']

function Cone({ cls = '', style }) {
  return <span className={`sp-cone ${cls}`} style={style}><i /><i /><i /><i /><i /><i /></span>
}

export default function Spotlight({ kind = 'cone', lit }) {
  const ref = useRef(null)
  // الكشاف اللي ماشي مع الماوس: بينزلق ورا الماوس بنعومة. على الموبايل (من غير ماوس) بيتحرك لوحده
  useEffect(() => {
    if (kind !== 'mouse' || !lit) return
    const el = ref.current; if (!el) return
    const host = el.parentElement
    if (reducedMotion() || !matchMedia('(hover: hover)').matches) { el.classList.add('auto'); return }
    let tx = 0.5, ty = 0.45, x = tx, y = ty, raf = 0, on = true
    const move = (e) => { const r = host.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; if (!raf) raf = requestAnimationFrame(loop) }
    const loop = () => {
      raf = 0; x += (tx - x) * 0.12; y += (ty - y) * 0.12
      el.style.setProperty('--mx', `${(x * 100).toFixed(2)}%`); el.style.setProperty('--my', `${(y * 100).toFixed(2)}%`)
      if (on && (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001)) raf = requestAnimationFrame(loop)
    }
    host.addEventListener('pointermove', move)
    return () => { on = false; host.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [kind, lit])

  // الكشاف بيقف لما الهيدر يختفي من الشاشة (توفير للموبايل والبطارية)
  useEffect(() => {
    const el = ref.current; if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => el.classList.toggle('off', !e.isIntersecting))
    io.observe(el.parentElement || el); return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} className={`sp sp-k-${kind}${lit ? ' lit' : ''}`} aria-hidden="true">
      {kind === 'cone' && <><span className="sp-dark" /><span className="sp-tilt"><Cone /></span><span className="sp-pool" /></>}
      {(kind === 'search' || kind === 'mouse') && <><span className="sp-mask" /><span className="sp-warm" /></>}
      {kind === 'stage' && <>
        <span className="sp-dark" />
        <Cone cls="st st1" /><Cone cls="st st2" /><Cone cls="st st3" />
        <span className="sp-bulb b1" /><span className="sp-bulb b2" /><span className="sp-bulb b3" />
      </>}
      {kind === 'scan' && <><span className="sp-bar" /><span className="sp-bar sp-bar2" /></>}
      {kind === 'lamp' && <>
        <span className="sp-dark" />
        <span className="sp-swing">
          <span className="sp-cable" />
          <span className="sp-shade"><i /></span>
          <Cone cls="lp" />
        </span>
      </>}
    </div>
  )
}
