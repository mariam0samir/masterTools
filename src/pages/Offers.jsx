// صفحة «العروض» (/offers): هيدر بالأرقام وعداد أقرب عرض بيخلص — العرض الأقوى بالتفصيل — كل العروض بفلاتر وترتيب — مقارنة — معلومات الطلب
// كل الأرقام محسوبة من الأسعار الحقيقية (السعر قبل/بعد) — مفيش أرقام متألفة
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLang, T } from '../lib/i18n'
import { useCart, useSettings } from '../lib/store'
import { useDealItems, dealMath, timeLeft } from '../lib/deals'
import { Icon, flyToCart, useReveal, useTitle } from '../components/ui'
import '../styles/offers.css'

const CATS = { fastening: ['مسدسات', 'Tools'], kits: ['أطقم', 'Kits'], safety: ['حماية', 'Safety'], accessories: ['إكسسوارات', 'Accessories'] }
const n2 = (x) => String(x).padStart(2, '0')

function Timer({ c, ar, big }) {
  if (!c) return null
  const u = ar ? ['يوم', 'ساعة', 'دقيقة', 'ثانية'] : ['days', 'hrs', 'min', 'sec']
  return (
    <span className={`of-timer${big ? ' big' : ''}`} dir="ltr" role="timer">
      {[c.d, n2(c.h), n2(c.m), n2(c.s)].map((v, i) => (i === 0 && !c.d ? null : <i key={i}><b>{v}</b><small>{u[i]}</small></i>))}
    </span>
  )
}

export default function Offers() {
  const { lang, tx, money, t } = useLang()
  const ar = lang === 'ar'
  const nav = useNavigate()
  const { add, setOpen } = useCart()
  const ship = Number(useSettings().shipping_fee || 0)
  const { items, now } = useDealItems()
  const [cat, setCat] = useState('all')
  const [sort, setSort] = useState('save')
  const [qty, setQty] = useState(1)
  const [pic, setPic] = useState(0)
  const [added, setAdded] = useState('')
  useTitle(ar ? 'العروض | MASTER TOOLS' : 'Deals | MASTER TOOLS', { desc: ar ? 'كل عروض ماستر تولز: الأسعار قبل وبعد الخصم والتوفير، والدفع عند الاستلام.' : 'All MASTER TOOLS deals: prices before and after, and what you save.' })
  useReveal([lang, items.length, cat, sort])

  const rich = useMemo(() => items.map((it) => ({ ...it, ...dealMath(it.p) })), [items])
  // العرض الأقوى = أكبر توفير بالجنيه (ولو مفيش خصومات: أول عرض)
  const top = useMemo(() => [...rich].sort((a, b) => b.save - a.save)[0], [rich])
  const stats = useMemo(() => ({
    n: rich.length,
    off: Math.max(0, ...rich.map((x) => x.off)),
    save: Math.max(0, ...rich.map((x) => x.save)),
    end: rich.map((x) => x.ends_at).filter((e) => e && new Date(e).getTime() > now).sort()[0],
  }), [rich, now])
  const cats = [...new Set(rich.map((x) => x.p.category))]
  const list = rich.filter((x) => cat === 'all' || x.p.category === cat)
    .sort((a, b) => (sort === 'save' ? b.save - a.save || b.off - a.off : sort === 'low' ? a.p.price - b.p.price : b.off - a.off))

  const buy = (e, p, q = 1, go) => {
    e.preventDefault()
    add(p, q)
    if (go) { nav('/checkout'); return }
    flyToCart(e.currentTarget.closest('.of-card, .of-top')?.querySelector('img'))
    setAdded(p.slug); setTimeout(() => setAdded(''), 1400)
  }

  if (!rich.length) {
    return (
      <section className="of-empty es-wrap">
        <span className="of-empty-ic"><Icon name="tag" size={34} /></span>
        <h1>{ar ? 'مفيش عروض شغالة دلوقتي' : 'No deals right now'}</h1>
        <p>{ar ? 'تابعنا — العروض الجاية بتظهر هنا أول بأول. وفي الوقت ده تقدر تشوف كل المنتجات.' : 'New deals show up here. Meanwhile, browse all products.'}</p>
        <Link to="/shop" className="es-btn">{t('shopNow')}</Link>
      </section>
    )
  }

  const tp = top.p
  const imgs = (tp.images || []).slice(0, 5)
  const topC = timeLeft(top.ends_at, now)
  const specs = (tp.specs || []).slice(0, 4)
  const desc = tx(tp, 'desc')

  return (
    <div className="of">
      {/* ── الهيدر ── */}
      <header className="of-hero">
        <div className="es-wrap of-hero-in">
          <nav className="of-crumb" aria-label={ar ? 'مسار الصفحة' : 'Breadcrumb'}><Link to="/">{t('home')}</Link><span>/</span><b>{t('offers')}</b></nav>
          <p className="of-k">{ar ? 'عروض ماستر تولز' : 'MASTER TOOLS deals'}</p>
          <h1>{ar ? <>أسعار أقل.<br /><em>نفس القوة.</em></> : <>Lower prices.<br /><em>Same power.</em></>}</h1>
          <dl className="of-stats">
            <div><dt>{ar ? 'عروض شغالة' : 'Live deals'}</dt><dd>{stats.n.toLocaleString(ar ? 'ar-EG' : 'en')}</dd></div>
            {stats.off > 0 && <div><dt>{ar ? 'خصم لحد' : 'Up to'}</dt><dd>{stats.off.toLocaleString(ar ? 'ar-EG' : 'en')}%</dd></div>}
            {stats.save > 0 && <div><dt>{ar ? 'توفير لحد' : 'Save up to'}</dt><dd>{money(stats.save)}</dd></div>}
          </dl>
          {stats.end && <div className="of-hero-timer"><span>{ar ? 'أقرب عرض بيخلص بعد' : 'Nearest deal ends in'}</span><Timer c={timeLeft(stats.end, now)} ar={ar} big /></div>}
        </div>
      </header>

      {/* ── العرض الأقوى ── */}
      <section className="es-wrap of-sec">
        <div className="of-top" data-reveal>
          <div className="of-gal">
            <div className="of-main">
              {top.off > 0 && <span className="of-ribbon">-{top.off}%</span>}
              <img src={imgs[pic] || imgs[0]} alt={tx(tp, 'name')} />
            </div>
            {imgs.length > 1 && (
              <div className="of-thumbs">{imgs.map((src, i) => (
                <button key={src} type="button" className={i === pic ? 'on' : ''} onClick={() => setPic(i)} aria-label={`${ar ? 'صورة' : 'Image'} ${i + 1}`}><img src={src} alt="" loading="lazy" /></button>))}</div>)}
          </div>
          <div className="of-info">
            <p className="of-badge">{(ar ? top.label_ar : top.label_en) || (ar ? 'أقوى عرض دلوقتي' : 'Top deal right now')}</p>
            <h2>{tx(tp, 'name')}</h2>
            {desc && <p className="of-desc">{desc.length > 240 ? `${desc.slice(0, 240)}…` : desc}</p>}
            <div className="of-price">
              <strong>{money(tp.price)}</strong>
              {tp.old_price > tp.price && <del>{money(tp.old_price)}</del>}
            </div>
            {top.save > 0 && (
              <div className="of-save">
                <span>{ar ? `هتوفّر ${money(top.save)}` : `You save ${money(top.save)}`}</span>
                <i style={{ '--w': `${top.off}%` }}><b /></i>
                <small>{ar ? `${top.off}% من السعر` : `${top.off}% off`}</small>
              </div>)}
            {topC && <div className="of-ends"><span>{ar ? 'العرض بيخلص بعد' : 'Ends in'}</span><Timer c={topC} ar={ar} /></div>}
            {specs.length > 0 && (
              <ul className="of-specs">{specs.map((s, i) => <li key={i}><span>{ar ? s.k_ar : s.k_en || s.k_ar}</span><b>{ar ? s.v_ar : s.v_en || s.v_ar}</b></li>)}</ul>)}
            {tp.stock != null && tp.stock <= 0 ? <p className="of-out">{ar ? 'المنتج ده خلص — هيرجع قريب' : 'Sold out for now'}</p> : (
              <div className="of-buy">
                <div className="of-qty" role="group" aria-label={ar ? 'الكمية' : 'Quantity'}>
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="-"><Icon name="minus" size={16} /></button>
                  <span>{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="+"><Icon name="plus" size={16} /></button>
                </div>
                <button type="button" className="es-btn" onClick={(e) => { buy(e, tp, qty); setTimeout(() => setOpen(true), 900) }}>{added === tp.slug ? t('added') : t('addToCart')}</button>
                <button type="button" className="es-btn ghost of-now" onClick={(e) => buy(e, tp, qty, true)}>{t('buyNow')}</button>
              </div>)}
            <ul className="of-trust">
              <li><Icon name="cash" size={18} />{t('cod')}</li>
              <li><Icon name="truck" size={18} />{ship ? (ar ? `الشحن ${money(ship)} لأي محافظة` : `Shipping ${money(ship)}`) : t('sv.ship')}</li>
              <li><Icon name="shield" size={18} />{ar ? 'منتج أصلي من ماستر تولز' : 'Genuine MASTER TOOLS'}</li>
            </ul>
            <Link to={`/p/${tp.slug}`} className="of-more">{ar ? 'كل تفاصيل المنتج' : 'Full product details'} <span aria-hidden="true">{ar ? '←' : '→'}</span></Link>
          </div>
        </div>
      </section>

      {/* ── كل العروض ── */}
      {rich.length > 1 && (
        <section className="es-wrap of-sec">
          <div className="of-head">
            <h2>{ar ? 'كل العروض' : 'All deals'}</h2>
            <div className="of-tools">
              {cats.length > 1 && (
                <div className="of-chips" role="tablist">
                  <button role="tab" aria-selected={cat === 'all'} onClick={() => setCat('all')}>{ar ? 'الكل' : 'All'}</button>
                  {cats.map((c) => <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}>{(CATS[c] || [c, c])[ar ? 0 : 1]}</button>)}
                </div>)}
              <label className="of-sort"><span>{ar ? 'ترتيب:' : 'Sort:'}</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="save">{ar ? 'أكبر توفير' : 'Biggest saving'}</option>
                  <option value="off">{ar ? 'أعلى نسبة خصم' : 'Highest %'}</option>
                  <option value="low">{ar ? 'الأرخص' : 'Lowest price'}</option>
                </select></label>
            </div>
          </div>
          <div className="of-grid">
            {list.map((x, i) => {
              const c = timeLeft(x.ends_at, now)
              const out = x.p.stock != null && x.p.stock <= 0
              return (
                <article key={x.slug} className="of-card" data-reveal style={{ '--i': i }}>
                  <Link to={`/p/${x.slug}`} className="of-cimg" aria-label={tx(x.p, 'name')}>
                    {x.off > 0 && <span className="of-ribbon sm">-{x.off}%</span>}
                    {((ar ? x.label_ar : x.label_en)) && <span className="of-tag">{ar ? x.label_ar : x.label_en}</span>}
                    <img src={x.p.images?.[0]} alt="" loading="lazy" />
                  </Link>
                  <div className="of-cbody">
                    <Link to={`/p/${x.slug}`} className="of-cname">{tx(x.p, 'name')}</Link>
                    <div className="of-cprice"><strong>{money(x.p.price)}</strong>{x.p.old_price > x.p.price && <del>{money(x.p.old_price)}</del>}</div>
                    {x.save > 0 ? (
                      <div className="of-meter"><i style={{ '--w': `${x.off}%` }}><b /></i><span>{ar ? `وفّر ${money(x.save)}` : `Save ${money(x.save)}`}</span></div>
                    ) : <div className="of-meter none"><span>{ar ? 'بسعره العادي' : 'Regular price'}</span></div>}
                    {c && <Timer c={c} ar={ar} />}
                    <div className="of-cact">
                      {out ? <span className="of-soldout">{ar ? 'خلص' : 'Sold out'}</span>
                        : <button type="button" className="es-btn sm" onClick={(e) => buy(e, x.p)}>{added === x.slug ? t('added') : t('addToCart')}</button>}
                      <Link to={`/p/${x.slug}`} className="of-link">{ar ? 'التفاصيل' : 'Details'}</Link>
                    </div>
                  </div>
                </article>)
            })}
          </div>
        </section>
      )}

      {/* ── مقارنة ── */}
      {rich.length > 1 && (
        <section className="es-wrap of-sec">
          <div className="of-head"><h2>{ar ? 'قارن بين العروض' : 'Compare deals'}</h2></div>
          <div className="of-cmp-wrap" data-reveal>
            <table className="of-cmp">
              <thead><tr><th scope="col"><span className="sr-only">{ar ? 'المنتج' : 'Product'}</span></th>{rich.map((x) => (
                <th key={x.slug} scope="col"><Link to={`/p/${x.slug}`}><img src={x.p.images?.[0]} alt="" loading="lazy" /><span>{tx(x.p, 'name')}</span></Link></th>))}</tr></thead>
              <tbody>
                <tr><th scope="row">{ar ? 'سعر العرض' : 'Deal price'}</th>{rich.map((x) => <td key={x.slug}><b className="red">{money(x.p.price)}</b></td>)}</tr>
                <tr><th scope="row">{ar ? 'السعر قبل العرض' : 'Was'}</th>{rich.map((x) => <td key={x.slug}>{x.p.old_price > x.p.price ? <del>{money(x.p.old_price)}</del> : '—'}</td>)}</tr>
                <tr><th scope="row">{ar ? 'التوفير' : 'You save'}</th>{rich.map((x) => <td key={x.slug}>{x.save ? `${money(x.save)} (${x.off}%)` : '—'}</td>)}</tr>
                <tr><th scope="row">{ar ? 'القسم' : 'Category'}</th>{rich.map((x) => <td key={x.slug}>{(CATS[x.p.category] || [x.p.category, x.p.category])[ar ? 0 : 1]}</td>)}</tr>
                <tr><th scope="row">{ar ? 'متاح؟' : 'In stock'}</th>{rich.map((x) => <td key={x.slug}>{x.p.stock != null && x.p.stock <= 0 ? <span className="no">{ar ? 'خلص' : 'No'}</span> : <span className="yes">{ar ? 'متاح' : 'Yes'}</span>}</td>)}</tr>
                <tr><th scope="row"><span className="sr-only">{ar ? 'اطلب' : 'Order'}</span></th>{rich.map((x) => <td key={x.slug}>{!(x.p.stock != null && x.p.stock <= 0) && <button type="button" className="es-btn sm" onClick={(e) => buy(e, x.p)}>{added === x.slug ? t('added') : t('addToCart')}</button>}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── إزاي تطلب ── */}
      <section className="es-wrap of-sec">
        <ol className="of-steps" data-reveal>
          <li><b>1</b><div><h3>{ar ? 'اختار العرض' : 'Pick a deal'}</h3><p>{ar ? 'ضيفه للسلة بالكمية اللي محتاجها.' : 'Add it to your cart.'}</p></div></li>
          <li><b>2</b><div><h3>{ar ? 'اكتب عنوانك' : 'Enter your address'}</h3><p>{ar ? 'الاسم والموبايل والعنوان — من غير تسجيل.' : 'Name, phone and address — no account.'}</p></div></li>
          <li><b>3</b><div><h3>{ar ? 'ادفع لما يوصلك' : 'Pay on delivery'}</h3><p>{ar ? 'هنكلمك نأكد الطلب، وتدفع عند الاستلام.' : 'We call to confirm; you pay on delivery.'}</p></div></li>
        </ol>
      </section>
    </div>
  )
}
