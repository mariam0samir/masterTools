// «ممر المسدسات» — وإنتي نازلة لتحت، المسدسات التلاتة ماشيين بالعرض، واللي في النص بيكبر وخلفيته بتاخد لونه
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useProducts } from '../lib/store'
import { reducedMotion } from '../components/ui'

const GUNS = [
  { slug: 'fastening-tool-yellow', word: 'YELLOW', ar: 'الأصفر', c1: '#fff6d6', c2: '#fdc62e', ink: '#1f1a05' },
  { slug: 'fastening-tool-orange', word: 'ORANGE', ar: 'البرتقالي', c1: '#ffe6d3', c2: '#f97316', ink: '#2a1205' },
  { slug: 'fastening-tool-red', word: 'RED', ar: 'الأحمر', c1: '#ffd9dc', c2: '#e11d2a', ink: '#fff' },
]
const clamp = (x) => Math.min(1, Math.max(0, x))

export default function Corridor() {
  const { lang, tx, money } = useLang()
  const ar = lang === 'ar'
  const all = useProducts()
  const list = GUNS.map((g) => ({ ...g, p: all.find((x) => x.slug === g.slug) })).filter((g) => g.p)
  const sec = useRef(null)
  const track = useRef(null)
  useEffect(() => {
    const el = sec.current, tr = track.current; if (!el || !tr) return
    const panels = [...tr.children]
    if (reducedMotion()) return
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect()
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight))
      const max = tr.scrollWidth - innerWidth
      const x = p * max * (ar ? 1 : -1)
      tr.style.transform = `translate3d(${x}px,0,0)`
      const mid = innerWidth / 2
      panels.forEach((pn) => {
        const b = pn.getBoundingClientRect()
        const d = clamp(Math.abs(b.left + b.width / 2 - mid) / innerWidth)
        pn.style.setProperty('--d', d.toFixed(3))
      })
    }) }
    on(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [ar, list.length])
  if (!list.length) return null
  return (
    <section className="cor" ref={sec} style={{ height: `${list.length * 100 + 40}vh` }} aria-label={ar ? 'اختار لونك' : 'Pick your colour'}>
      <div className="cor-pin">
        <div className="cor-track" ref={track}>
          {list.map((g, i) => (
            <article key={g.slug} className="cor-panel" style={{ '--c1': g.c1, '--c2': g.c2, '--ink': g.ink }}>
              <span className="cor-word" aria-hidden="true" dir="ltr">{g.word}</span>
              <div className="cor-img"><img src={g.p.images?.[0]} alt={tx(g.p, 'name')} loading={i ? 'lazy' : 'eager'} /></div>
              <div className="cor-txt">
                <small>{`0${i + 1} / 0${list.length}`}</small>
                <h3>{ar ? `المسدس ${g.ar}` : `The ${g.word.toLowerCase()} tool`}</h3>
                <p>{money(g.p.price)}</p>
                <Link to={`/p/${g.slug}`} className="es-btn">{ar ? 'شوف المسدس' : 'See the tool'}</Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
