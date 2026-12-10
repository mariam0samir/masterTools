// «اعمل طقمك بنفسك» — يختار لون المسدس ويضيف الإكسسوارات، والسعر بيتجمع قدامه، وبعدين يضيف الكل للسلة
import { useMemo, useState } from 'react'
import { useLang } from '../lib/i18n'
import { useCart, useProducts } from '../lib/store'
import { Icon, flyToCart } from '../components/ui'

const GUNS = [['fastening-tool-yellow', '#f5c400'], ['fastening-tool-orange', '#f97316'], ['fastening-tool-red', '#e11d2a']]
const EXTRAS = ['safety-glasses', 'spare-parts-pack', 'cleaning-brush', 'oil-bottle']

export default function Builder() {
  const { lang, tx, money } = useLang()
  const ar = lang === 'ar'
  const all = useProducts()
  const { add, setOpen } = useCart()
  const by = useMemo(() => Object.fromEntries(all.map((p) => [p.slug, p])), [all])
  const guns = GUNS.filter(([s]) => by[s])
  const extras = EXTRAS.filter((s) => by[s])
  const [gun, setGun] = useState(guns[0]?.[0])
  const [pick, setPick] = useState(() => new Set(extras.slice(0, 2)))
  const [added, setAdded] = useState(false)
  if (!guns.length) return null
  const g = by[gun] || by[guns[0][0]]
  const chosen = [g, ...extras.filter((s) => pick.has(s)).map((s) => by[s])]
  const total = chosen.reduce((a, p) => a + Number(p.price || 0), 0)
  const toggle = (s) => setPick((x) => { const n = new Set(x); n.has(s) ? n.delete(s) : n.add(s); return n })
  const addAll = (e) => {
    chosen.forEach((p) => add(p))
    flyToCart(e.currentTarget.closest('.bd')?.querySelector('.bd-main img'))
    setAdded(true); setTimeout(() => { setAdded(false); setOpen(true) }, 900)
  }
  return (
    <section className="bd es-sec" id="builder">
      <div className="es-wrap">
        <div className="es-head" data-reveal><h2>{ar ? 'اعمل طقمك بنفسك' : 'Build your own kit'}</h2><p>{ar ? 'اختار اللون وضيف اللي محتاجه' : 'Pick a colour and add what you need'}</p></div>
        <div className="bd-grid">
          <div className="bd-preview" data-reveal="zoom">
            <div className="bd-main" key={g.slug}><img src={g.images?.[0]} alt={tx(g, 'name')} /></div>
            <div className="bd-extras">
              {extras.map((s) => <img key={s} src={by[s].images?.[0]} alt="" className={pick.has(s) ? 'on' : ''} />)}
            </div>
          </div>
          <div className="bd-panel" data-reveal>
            <h3>{ar ? '١. لون المسدس' : '1. Tool colour'}</h3>
            <div className="bd-colors" role="radiogroup" aria-label={ar ? 'لون المسدس' : 'Tool colour'}>
              {guns.map(([s, c]) => (
                <button key={s} type="button" role="radio" aria-checked={gun === s} className={gun === s ? 'on' : ''} onClick={() => setGun(s)}>
                  <i style={{ background: c }} /><span>{tx(by[s], 'name')}</span><b>{money(by[s].price)}</b>
                </button>
              ))}
            </div>
            <h3>{ar ? '٢. الإكسسوارات' : '2. Accessories'}</h3>
            <div className="bd-list">
              {extras.map((s) => (
                <label key={s} className={pick.has(s) ? 'on' : ''}>
                  <input type="checkbox" checked={pick.has(s)} onChange={() => toggle(s)} />
                  <img src={by[s].images?.[0]} alt="" /><span>{tx(by[s], 'name')}</span><b>{money(by[s].price)}</b>
                  <em><Icon name="check" size={14} /></em>
                </label>
              ))}
            </div>
            <div className="bd-total">
              <div><small>{ar ? `الإجمالي (${chosen.length} منتجات)` : `Total (${chosen.length} items)`}</small><strong key={total}>{money(total)}</strong></div>
              <button type="button" className="es-btn" onClick={addAll}>{added ? (ar ? 'اتضافوا ✓' : 'Added ✓') : (ar ? 'أضف الكل للسلة' : 'Add all to cart')}</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
