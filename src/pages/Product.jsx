import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart, useProducts, isCutout, sb, sbReady, waLink } from '../lib/store'
import { CONFIG } from '../lib/config'
import { Icon, flyToCart, useReveal, useTitle, SITE_URL } from '../components/ui'
import ECard from '../components/ECard'
import NotFound from './NotFound'

export default function Product() {
  const { slug } = useParams()
  const { t, tx, lang, money } = useLang()
  const products = useProducts()
  const { add, setOpen, wish, toggleWish } = useCart()
  const nav = useNavigate()
  const p = products.find((x) => x.slug === slug)
  const [img, setImg] = useState(0)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState(0)
  const [added, setAdded] = useState(false)
  const [notified, setNotified] = useState(false)
  const [bar, setBar] = useState(false)
  const [extra, setExtra] = useState(() => new Set())
  const [extraDone, setExtraDone] = useState(false)
  const main = useRef(null)
  const buyRef = useRef(null)
  useEffect(() => { setImg(0); setQty(1); setTab(0); setExtra(new Set()) }, [slug])
  // شريط الشراء الثابت: بيظهر لما زرار «أضف للسلة» الأصلي يطلع برة الشاشة
  useEffect(() => {
    const el = buyRef.current; if (!el) { setBar(false); return }
    const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(el); return () => io.disconnect()
  })
  useReveal([slug, lang])

  // SEO: العنوان والوصف وصورة المشاركة، وبيانات المنتج لجوجل (Product schema)
  useTitle(p ? `${tx(p, 'name')} | MASTER TOOLS` : '', p ? { desc: `${tx(p, 'desc')} ${lang === 'ar' ? 'السعر' : 'Price'}: ${money(p.price)}`, image: p.images?.[0] } : { noindex: true })
  useEffect(() => {
    if (!p) return
    const abs = (u) => new URL(u, SITE_URL + '/').href
    const ld = document.createElement('script'); ld.type = 'application/ld+json'
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: tx(p, 'name'), description: tx(p, 'desc'), sku: p.slug, url: abs(`/p/${p.slug}`),
      image: (p.images || []).map(abs), brand: { '@type': 'Brand', name: 'MASTER TOOLS' },
      offers: { '@type': 'Offer', url: abs(`/p/${p.slug}`), priceCurrency: 'EGP', price: p.price, itemCondition: 'https://schema.org/NewCondition', availability: p.stock == null || p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: 'MASTER TOOLS' } } })
    document.getElementById('ld-product')?.remove() // النسخة الثابتة من وقت الـ build
    document.head.append(ld)
    return () => ld.remove()
  }, [p, tx])

  if (!p) return <NotFound />
  const out = p.stock != null && p.stock <= 0
  const off = p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0
  const liked = wish.includes(p.id)
  const spec = (s, f) => s[`${f}_${lang}`] || s[`${f}_ar`]
  const zoom = (e) => {
    const m = main.current; if (e.pointerType !== 'mouse' || !m) return
    const r = m.getBoundingClientRect(), im = m.querySelector('img')
    im.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`; im.style.transform = 'scale(1.8)'
  }
  const unzoom = () => { const im = main.current?.querySelector('img'); if (im) im.style.transform = '' }
  const onAdd = () => { add(p, qty); flyToCart(main.current?.querySelector('img')); setAdded(true); setTimeout(() => { setAdded(false); setOpen(true) }, 900) }
  const notify = async (e) => {
    e.preventDefault()
    const phone = e.target.phone.value.trim()
    try { if (sbReady()) await sb('/rest/v1/restock_requests', { method: 'POST', body: { product_id: p.id, phone }, headers: { Prefer: 'return=minimal' } }) } catch {}
    setNotified(true)
  }
  const share = async () => { if (navigator.share) navigator.share({ title: tx(p, 'name'), url: location.href }).catch(() => {}); else try { await navigator.clipboard.writeText(location.href) } catch {} }
  const tabs = [
    [t('specs'), <table style={{ width: '100%', borderCollapse: 'collapse' }}><tbody>{(p.specs || []).map((s, k) => <tr key={k}><th style={{ textAlign: 'start', padding: '12px 0', borderBottom: '1px solid var(--line)', width: '34%', fontWeight: 500 }}>{spec(s, 'k')}</th><td style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>{spec(s, 'v')}</td></tr>)}</tbody></table>],
    [t('shipping'), <p>{t('shipText')}</p>],
    [t('faq'), <><details className="fgroup" open><summary>{t('q1')}</summary><div><p>{t('a1')}</p></div></details><details className="fgroup"><summary>{t('q2')}</summary><div><p>{t('a2')}</p></div></details></>],
  ]
  const related = products.filter((x) => x.id !== p.id && x.category === p.category).concat(products.filter((x) => x.id !== p.id && x.category !== p.category)).slice(0, 4)
  // «اشتري معاه»: الإكسسوارات للمسدسات والأطقم
  // الطقم اللي فيه نفس المسدس + الشنطة — بيظهر أول اختيار في «اشتري معاه»
  // المسدس الأحمر بييجي أصلًا بالشنطة وكل حاجاتها، فمفيش طقم يتعرض معاه
  const KIT_FOR = {}
  const kit = KIT_FOR[p.slug] ? products.find((x) => x.slug === KIT_FOR[p.slug]) : null
  const accs = ['fastening', 'kits'].includes(p.category) ? products.filter((x) => ['safety', 'accessories'].includes(x.category) && !(x.stock != null && x.stock <= 0)) : []
  const withList = kit && !(kit.stock != null && kit.stock <= 0) ? [kit, ...accs] : accs
  const extraTotal = withList.filter((x) => extra.has(x.id)).reduce((a, x) => a + Number(x.price || 0), 0)
  const toggleExtra = (id) => setExtra((s0) => { const n = new Set(s0); n.has(id) ? n.delete(id) : n.add(id); return n })
  const addExtras = () => { withList.filter((x) => extra.has(x.id)).forEach((x) => add(x)); setExtraDone(true); setTimeout(() => { setExtraDone(false); setOpen(true) }, 900) }
  const waText = `${lang === 'ar' ? 'عايز أطلب' : 'I would like to order'}: ${tx(p, 'name')}\n${lang === 'ar' ? 'الكمية' : 'Qty'}: ${qty}\n${lang === 'ar' ? 'السعر' : 'Price'}: ${money(p.price * qty)}\n${location.href}`

  return (
    <>
      <div className="pdp wrap">
        <nav className="crumbs"><Link to="/">{t('home')}</Link><span>/</span><Link to="/shop">{t('shop')}</Link><span>/</span><span>{tx(p, 'name')}</span></nav>
        <div className="pdp-grid">
          <div className="pg">
            <div className="pg-thumbs">{p.images.map((s, i) => <button key={s} type="button" className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={String(i + 1)}><img className={isCutout(s) ? '' : 'photo'} src={s} alt="" loading="lazy" /></button>)}</div>
            <div className="pg-main" ref={main} onPointerMove={zoom} onPointerLeave={unzoom}>
              <div className="pg-badges">{p.badge === 'new' && <span className="bdg">{t('new')}</span>}{off > 0 && <span className="bdg gold" dir="ltr">-{off}%</span>}</div>
              <img key={img} className={isCutout(p.images[img]) ? '' : 'photo'} src={p.images[img]} alt={tx(p, 'name')} fetchPriority="high" />
            </div>
          </div>
          <div className="pinfo">
            <p className="pinfo-brand">MASTER TOOLS</p>
            <h1>{tx(p, 'name')}</h1>
            <p className="pinfo-tag">{t(['kits', 'safety', 'accessories'].includes(p.category) ? p.category : 'fastening')}</p>
            <div className="pinfo-price"><span>{money(p.price)}</span>{p.old_price ? <del>{money(p.old_price)}</del> : null}</div>
            <p className="muted">{tx(p, 'desc')}</p>
            {out ? (
              <div className="opt"><p><b>{t('outText')}</b></p>
                {notified ? <p className="ok">{t('notifyOk')}</p> : (
                  <form className="news" onSubmit={notify} style={{ maxWidth: 440 }}>
                    <input name="phone" type="tel" inputMode="numeric" required pattern="01[0125][0-9]{8}" placeholder={t('notifyPh')} aria-label={t('notifyPh')} style={{ borderColor: 'var(--line-2)', color: 'var(--ink)' }} />
                    <button className="btn btn-dark">{t('notify')}</button>
                  </form>)}
              </div>
            ) : (
              <>
                <div className="opt"><p>{t('qty')}</p></div>
                <div className="buy" ref={buyRef}>
                  <div className="stepper"><button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="-"><Icon name="minus" size={16} /></button><span>{qty}</span><button type="button" onClick={() => setQty(Math.min(99, qty + 1))} aria-label="+"><Icon name="plus" size={16} /></button></div>
                  <button type="button" className="btn btn-dark grow" onClick={onAdd}>{added ? t('added') : t('addToCart')}</button>
                  <button type="button" className={`wish-btn ${liked ? 'on' : ''}`} onClick={() => toggleWish(p.id)} aria-label={t('wishlist')} aria-pressed={liked}><Icon name="heart" fill={liked ? 'currentColor' : 'none'} /></button>
                </div>
                <div className="buy2">
                  <button type="button" className="btn btn-gold" onClick={() => { add(p, qty); nav('/checkout') }}>{t('buyNow')}</button>
                  {CONFIG.WHATSAPP
                    ? <a className="btn btn-wa" target="_blank" rel="noopener noreferrer" href={waLink(waText)}>{t('orderWa')}</a>
                    : <button type="button" className="btn btn-line" onClick={share}><Icon name="share" size={16} /> {t('share')}</button>}
                </div>
              </>
            )}
            <div className="chips-attr">{(p.specs || []).map((s, k) => <div key={k}><small>{spec(s, 'k')}</small><b>{spec(s, 'v')}</b></div>)}</div>
            {withList.length > 0 && !out && (
              <div className="bw">
                <h3>{lang === 'ar' ? 'اشتري معاه' : 'Buy it with'}</h3>
                <div className="bw-list">
                  {withList.map((x) => (
                    <label key={x.id} className={`${extra.has(x.id) ? 'on' : ''} ${x.category === 'kits' ? 'is-kit' : ''}`}>
                      <input type="checkbox" checked={extra.has(x.id)} onChange={() => toggleExtra(x.id)} />
                      <img src={x.images?.[0]} alt="" loading="lazy" />
                      <span>{tx(x, 'name')}{x.category === 'kits' && <small>{lang === 'ar' ? 'الشنطة + النظارة + الإكسسوارات + قطع الغيار' : 'Case + glasses + accessories + spare parts'}</small>}</span><b>{money(x.price)}</b><em><Icon name="check" size={13} /></em>
                    </label>
                  ))}
                </div>
                <button type="button" className="es-btn" disabled={!extra.size} onClick={addExtras}>
                  {extraDone ? t('added') : extra.size ? `${lang === 'ar' ? 'أضف' : 'Add'} ${extra.size} — ${money(extraTotal)}` : (lang === 'ar' ? 'اختار اللي محتاجه' : 'Pick what you need')}
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="ptabs">
          <div className="tabs" role="tablist">{tabs.map(([l], i) => <button key={i} type="button" role="tab" aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>{l}</button>)}</div>
          <div className="ptab-body" role="tabpanel" key={tab}>{tabs[tab][1]}</div>
        </div>
      </div>
      {!out && (
        <div className={`sbar ${bar ? 'on' : ''}`} aria-hidden={!bar}>
          <div className="es-wrap sbar-in">
            <img src={p.images?.[0]} alt="" />
            <div className="sbar-txt"><b>{tx(p, 'name')}</b><span>{money(p.price)}</span></div>
            <div className="stepper sm"><button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="-" tabIndex={bar ? 0 : -1}><Icon name="minus" size={14} /></button><span>{qty}</span><button type="button" onClick={() => setQty(Math.min(99, qty + 1))} aria-label="+" tabIndex={bar ? 0 : -1}><Icon name="plus" size={14} /></button></div>
            {CONFIG.WHATSAPP && <a className="sbar-wa" target="_blank" rel="noopener noreferrer" href={waLink(waText)} aria-label={t('orderWa')} tabIndex={bar ? 0 : -1}><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z" /></svg></a>}
            <button type="button" className="es-btn" onClick={onAdd} tabIndex={bar ? 0 : -1}>{added ? t('added') : t('addToCart')}</button>
          </div>
        </div>
      )}
      <section className="sec related"><div className="wrap">
        <div className="sec-head is-center"><h2 className="sec-title">{t('related')}</h2></div>
        <div className="es-grid cs-tint">{related.map((x, k) => <ECard key={x.slug} p={x} i={k} />)}</div>
      </div></section>
    </>
  )
}
