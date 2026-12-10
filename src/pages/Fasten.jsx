// «ثبّتها في ثانية» — المسدس بيدق المسمار في الخرسانة مع السكرول، وبعدها لعبة: كل ضغطة = مسمار جديد.
// كله كود وصورة المسدس المقصوصة (مفيش فيديو) فبيفضل حاد على أي شاشة.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { reducedMotion } from '../components/ui'

const IMPACT = 0.45 // نقطة الدقة في السكرول
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => x * x * (3 - 2 * x)

// صوت «طَق» بيتعمل بالكود (من غير ملف) — بيشتغل بس لما الزائر يضغط بنفسه
let actx = null
function tak() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)()
    const t = actx.currentTime
    const len = Math.floor(actx.sampleRate * 0.12)
    const buf = actx.createBuffer(1, len, actx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4)
    const n = actx.createBufferSource(); n.buffer = buf
    const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800
    const g = actx.createGain(); g.gain.setValueAtTime(0.55, t)
    n.connect(f).connect(g).connect(actx.destination); n.start(t)
    const o = actx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15)
    const og = actx.createGain(); og.gain.setValueAtTime(0.5, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
    o.connect(og).connect(actx.destination); o.start(t); o.stop(t + 0.2)
  } catch { /* المتصفح مش بيدعم الصوت — عادي */ }
}

export default function Fasten() {
  const { lang } = useLang()
  const ar = lang === 'ar'
  const sec = useRef(null)
  const scene = useRef(null)
  const gun = useRef(null)
  const [nails, setNails] = useState([])
  const [bursts, setBursts] = useState([])
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)
  const hit = useRef(false)
  const idRef = useRef(0)

  // دقة: مسمار + تراب وشرار + هزة
  const impact = useCallback((x, sound) => {
    const id = ++idRef.current
    setNails((l) => [...l.slice(-11), { id, x }])
    setBursts((l) => [...l, { id, x }])
    setTimeout(() => setBursts((l) => l.filter((b) => b.id !== id)), 900)
    const s = scene.current
    if (s && !reducedMotion()) { s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake') }
    if (sound) tak()
  }, [])

  // حركة السكرول
  useEffect(() => {
    const el = sec.current, g = gun.current; if (!el || !g) return
    if (reducedMotion()) { g.style.setProperty('--gy', '-8vh'); setNails([{ id: 0, x: 50 }]); setDone(true); return }
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect()
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight))
      let gy
      if (p < IMPACT) gy = -lerp(46, 0, ease(clamp(p / IMPACT)))
      else gy = -lerp(0, 8, ease(clamp((p - IMPACT) / 0.15)))
      if (!g.classList.contains('strike')) g.style.setProperty('--gy', `${gy.toFixed(2)}vh`)
      el.style.setProperty('--fp', p.toFixed(3))
      if (p >= IMPACT && !hit.current) { hit.current = true; impact(50, false) }
      if (p < IMPACT - 0.06 && hit.current) { hit.current = false; setNails([]) ; g.style.setProperty('--gx', '50') }
      setDone(p > 0.6)
    }) }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [impact])

  // اللعبة: المسدس يروح مكان جديد ويدق
  const fire = () => {
    const g = gun.current; if (!g || busy) return
    setBusy(true)
    // المسدس بيدق في الناحية اللي مفيهاش الكلام
    const x = Math.round(ar ? 44 + Math.random() * 44 : 12 + Math.random() * 44)
    g.style.setProperty('--gx', String(x))
    const wait = reducedMotion() ? 0 : 380
    setTimeout(() => {
      g.classList.add('strike')
      setTimeout(() => impact(x, true), reducedMotion() ? 0 : 140)
      setTimeout(() => { g.classList.remove('strike'); setBusy(false) }, reducedMotion() ? 0 : 340)
    }, wait)
  }
  const count = nails.length

  return (
    <section className="fx" ref={sec} aria-label={ar ? 'ثبّتها في ثانية' : 'Fix it in a second'}>
      <div className="fx-pin" ref={scene}>
        <div className="fx-head es-wrap">
          <p>{ar ? 'شوفه وهو شغال' : 'See it work'}</p>
          <h2>{ar ? 'ثبّتها في ثانية' : 'Fix it in a second'}</h2>
          <small>{ar ? 'انزلي لتحت عشان تشوفي المسدس وهو بيثبّت المسمار' : 'Scroll down to watch the tool drive the nail'}</small>
        </div>
        <span className="fx-ghost" aria-hidden="true" dir="ltr">FIX</span>

        <div className="fx-gun" ref={gun} style={{ '--gx': 50, '--gy': '-46vh' }} aria-hidden="true">
          <img src="/img/red-1200.webp" alt="" width="1200" height="399" />
        </div>

        <div className="fx-slab" aria-hidden="true">
          {nails.map((n) => (
            <span key={n.id} className="fx-nail" style={{ left: `${n.x}%` }}>
              <svg viewBox="0 0 40 120" width="30" height="90"><path className="fx-shaft" d="M17 10h6v92l-3 14-3-14z" /><rect className="fx-headp" x="4" y="2" width="32" height="9" rx="2" /></svg>
              <svg className="fx-crack" viewBox="0 0 120 40" width="120" height="40"><path d="M60 4 L40 14 L30 12 M60 4 L78 16 L92 13 M60 4 L57 22 L64 30 M60 4 L22 6 M60 4 L100 7" /></svg>
            </span>
          ))}
          {bursts.map((b) => (
            <span key={b.id} className="fx-burst" style={{ left: `${b.x}%` }}>
              {Array.from({ length: 22 }, (_, i) => {
                const a = (-Math.PI * (0.08 + 0.84 * (i / 21))) + (Math.random() - 0.5) * 0.3
                const d = 40 + Math.random() * 90
                return <i key={i} className={i % 3 === 0 ? 'spark' : 'dust'} style={{ '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d}px`, '--s': (0.6 + Math.random() * 0.9).toFixed(2) }} />
              })}
            </span>
          ))}
        </div>

        <div className={`fx-done ${done ? 'on' : ''}`}>
          <b>{ar ? 'اتثبّت ✓' : 'Fixed ✓'}</b>
          <div className="fx-btns">
            <button type="button" className="es-btn" onClick={fire} disabled={busy}>{ar ? 'جرّب بنفسك' : 'Try it yourself'}</button>
            <Link to="/p/fastening-tool-red" className="es-btn ghost">{ar ? 'اطلب المسدس' : 'Order the tool'}</Link>
          </div>
          <small aria-live="polite">{count > 1 ? (ar ? `ثبّتي ${count} مسامير` : `${count} nails fixed`) : (ar ? 'دوسي «جرّب بنفسك» وثبّتي مسمار جديد' : 'Press “Try it yourself” to drive another nail')}</small>
        </div>
      </div>
    </section>
  )
}
