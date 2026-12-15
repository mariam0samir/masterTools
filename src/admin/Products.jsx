import { DEFAULT_DEALS } from '../data/defaults'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CONFIG } from '../lib/config'
import { Icon, CATS, money, fold, Search, Empty, SureButton, compress } from './ui'

const EMPTY = { slug: '', name_ar: '', name_en: '', desc_ar: '', desc_en: '', category: 'fastening', price: '', old_price: '', stock: 0, badge: '', images: [], specs: [], featured: false, active: true, sort: 0 }
const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

async function uploadImage(api, file) {
  const blob = await compress(file)
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`
  await api(`/storage/v1/object/products/${name}`, { method: 'POST', body: blob, raw: true, headers: { 'Content-Type': 'image/webp', 'cache-control': '31536000' } })
  return `${CONFIG.SUPABASE_URL}/storage/v1/object/public/products/${name}`
}

/* ---------- الصور: رئيسية كبيرة والفرعية جنبها ---------- */
function Gallery({ api, msg, images, set }) {
  const [view, setView] = useState(0)
  const [busy, setBusy] = useState(0)
  const [over, setOver] = useState(false)
  const drag = useRef(null)
  const file = useRef(null)
  useEffect(() => { if (view >= images.length) setView(Math.max(0, images.length - 1)) }, [images.length, view])

  const add = async (files) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'))
    if (!list.length) return
    setBusy(list.length)
    for (const f of list) {
      try { const url = await uploadImage(api, f); set((imgs) => [...imgs, url]) } catch (e) { msg(`الصورة ${f.name} ما اترفعتش: ${e.message}`) }
      setBusy((b) => b - 1)
    }
  }
  const move = (from, to) => set((imgs) => { const a = [...imgs]; const [x] = a.splice(from, 1); a.splice(to, 0, x); return a })
  const makeMain = (i) => { move(i, 0); setView(0) }
  const remove = (i) => set((imgs) => imgs.filter((_, n) => n !== i))

  const main = images[view]
  return (
    <div className="a-gallery">
      <div className={`a-gmain${over ? ' over' : ''}`}
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true) } }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); setOver(false); add(e.dataTransfer.files) } }}>
        {main ? (
          <>
            <img src={main} alt="" />
            {view === 0 ? <span className="a-gtag">الصورة الرئيسية</span> : (
              <button type="button" className="a-gtag btn" onClick={() => makeMain(view)}><Icon n="star" s={15} />خليها الرئيسية</button>)}
            <button type="button" className="a-gdel" onClick={() => remove(view)} aria-label="امسحي الصورة دي"><Icon n="trash" s={17} /></button>
          </>
        ) : (
          <button type="button" className="a-gdrop" onClick={() => file.current.click()}>
            <Icon n="upload" s={30} /><b>اسحبي الصور هنا أو دوسي للاختيار</b><small>أول صورة هي الرئيسية. الصور بتتصغّر لوحدها قبل الرفع.</small>
          </button>)}
      </div>
      <div className="a-gthumbs">
        {images.map((s, i) => (
          <button type="button" key={s} draggable className={`a-gthumb${i === view ? ' on' : ''}`}
            onClick={() => setView(i)}
            onDragStart={() => { drag.current = i }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); if (drag.current != null && drag.current !== i) { move(drag.current, i); setView(i) } drag.current = null }}
            aria-label={i === 0 ? 'الصورة الرئيسية' : `صورة ${i + 1}`}>
            <img src={s} alt="" />{i === 0 && <span>رئيسية</span>}
          </button>))}
        {Array.from({ length: busy }, (_, i) => <span key={`b${i}`} className="a-gthumb loading" aria-label="بيترفع" />)}
        <button type="button" className="a-gthumb add" onClick={() => file.current.click()} aria-label="ضيفي صور"><Icon n="plus" s={22} /><small>ضيفي</small></button>
      </div>
      <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
      {images.length > 1 && <p className="muted small">اسحبي الصور الصغيرة عشان ترتبيها. التانية بتظهر لما العميل يقف على الكارت.</p>}
    </div>
  )
}

/* ---------- صفحة تعديل منتج ---------- */
// قايمة العروض الحالية (لو مفيش متختار: الافتراضي + أي منتج عليه خصم) — نفس منطق الموقع
function dealList(deals, all) {
  if (deals?.items?.length) return deals.items
  const a = DEFAULT_DEALS.filter((x) => all.some((p) => p.slug === x.slug)).map((x) => ({ ...x }))
  all.filter((p) => p.old_price > p.price && !a.some((x) => x.slug === p.slug)).forEach((p) => a.push({ slug: p.slug }))
  return a
}

function Editor({ api, msg, p, all, onDone }) {
  const start = useMemo(() => ({ ...EMPTY, ...p, old_price: p?.old_price ?? '', images: p?.images || [], specs: p?.specs || [] }), [p])
  const [d, setD] = useState(start)
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setD((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const setSpec = (i, k, v) => setD((x) => ({ ...x, specs: x.specs.map((s, n) => (n === i ? { ...s, [k]: v } : s)) }))
  const isNew = !p?.id

  // أماكن ظهور المنتج في الرئيسية (بتتحفظ في settings مع حفظ المنتج)
  const [place, setPlace] = useState(null) // { new, best, sale, deal }
  const [place0, setPlace0] = useState(null)
  useEffect(() => {
    const slug = p?.slug
    Promise.all([api('/rest/v1/settings?select=key,value&key=in.(home,deals)')]).then(([rows]) => {
      const v = Object.fromEntries((rows || []).map((r) => [r.key, r.value]))
      const picks = v.home?.picks || {}
      const dealSlugs = dealList(v.deals, all).map((x) => x.slug)
      const x = { new: !!slug && (picks.products_new || []).includes(slug), best: !!slug && (picks.products_best || []).includes(slug), sale: !!slug && (picks.products_sale || []).includes(slug), deal: !!slug && dealSlugs.includes(slug) }
      setPlace(x); setPlace0(x)
    }).catch(() => { const x = { new: false, best: false, sale: false, deal: false }; setPlace(x); setPlace0(x) })
  }, [api, p?.slug]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(d) !== JSON.stringify(start) || JSON.stringify(place) !== JSON.stringify(place0)
  const savePlaces = async (slug, oldSlug) => {
    if (!place || (JSON.stringify(place) === JSON.stringify(place0) && slug === oldSlug)) return
    const rows = await api('/rest/v1/settings?select=key,value&key=in.(home,deals)')
    const v = Object.fromEntries((rows || []).map((r) => [r.key, r.value]))
    const home = { ...(v.home || {}) }; const picks = { ...(home.picks || {}) }
    const tog = (list, on) => { const a = (list || []).filter((s) => s !== slug && s !== oldSlug); return on ? [slug, ...a] : a }
    picks.products_new = tog(picks.products_new, place.new)
    picks.products_best = tog(picks.products_best, place.best)
    picks.products_sale = tog(picks.products_sale, place.sale)
    home.picks = picks
    const deals = { active: true, ...(v.deals || {}) }
    const cur = dealList(v.deals, all)
    const keep = cur.filter((x) => x.slug !== slug && x.slug !== oldSlug)
    const mine = cur.find((x) => x.slug === slug || x.slug === oldSlug)
    deals.items = place.deal ? [...keep, { ...(mine || {}), slug }] : keep
    await api('/rest/v1/settings', { method: 'POST', body: [{ key: 'home', value: home }, { key: 'deals', value: deals }], headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } })
  }

  useEffect(() => { scrollTo(0, 0) }, [])
  useEffect(() => {
    if (!dirty) return
    const h = (e) => { e.preventDefault(); e.returnValue = '' }
    addEventListener('beforeunload', h); return () => removeEventListener('beforeunload', h)
  }, [dirty])

  const save = async (e) => {
    e.preventDefault()
    const slug = slugify(d.slug || d.name_en) || `product-${Date.now().toString(36)}`
    if (all.some((x) => x.slug === slug && x.id !== p?.id)) { msg('الرابط ده مستخدم لمنتج تاني — غيّريه.'); return }
    if (!d.images.length) { msg('ضيفي صورة واحدة على الأقل.'); return }
    const body = { ...d, slug, price: +d.price || 0, old_price: d.old_price === '' || d.old_price == null ? null : +d.old_price, stock: +d.stock || 0, sort: +d.sort || 0, specs: d.specs.filter((s) => s.k_ar || s.k_en) }
    delete body.id; delete body.created_at; delete body.sold
    setSaving(true)
    try {
      if (isNew) await api('/rest/v1/products', { method: 'POST', body, headers: { Prefer: 'return=minimal' } })
      else await api(`/rest/v1/products?id=eq.${p.id}`, { method: 'PATCH', body, headers: { Prefer: 'return=minimal' } })
      await savePlaces(slug, p?.slug || slug)
      msg(isNew ? 'اتضاف المنتج.' : 'اتحفظت التعديلات.', true); onDone(true)
    } catch (ex) { msg(ex.message) }
    setSaving(false)
  }
  const del = async () => { try { await api(`/rest/v1/products?id=eq.${p.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); msg('اتحذف المنتج.', true); onDone(true) } catch (ex) { msg(ex.message) } }
  const back = () => { if (!dirty || confirm('فيه تعديلات ما اتحفظتش. تخرجي من غير حفظ؟')) onDone(false) }

  const F = (k, label, props = {}) => <div className="field"><label htmlFor={`p-${k}`}>{label}</label><input id={`p-${k}`} value={d[k] ?? ''} onChange={set(k)} {...props} /></div>
  return (
    <form onSubmit={save} className="a-editor">
      <div className="a-edhead">
        <button type="button" className="a-icon-btn" onClick={back} aria-label="رجوع للمنتجات"><Icon n="back" /></button>
        <h2>{isNew ? 'منتج جديد' : d.name_ar || 'تعديل منتج'}</h2>
        {!isNew && d.slug && <a className="a-btn sm" href={`/p/${d.slug}`} target="_blank" rel="noreferrer"><Icon n="ext" s={16} />شوفيه في الموقع</a>}
      </div>
      <div className="a-edgrid">
        <div className="a-card">
          <h3>الصور</h3>
          <Gallery api={api} msg={msg} images={d.images} set={(fn) => setD((x) => ({ ...x, images: typeof fn === 'function' ? fn(x.images) : fn }))} />
        </div>
        <div className="a-edside">
          <div className="a-card">
            <h3>البيانات الأساسية</h3>
            <div className="a-fields">
              {F('name_ar', 'الاسم بالعربي', { required: true })}
              {F('name_en', 'الاسم بالإنجليزي', { dir: 'ltr' })}
              <div className="field"><label htmlFor="p-cat">القسم</label><select id="p-cat" value={d.category} onChange={set('category')}>{Object.entries(CATS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
              <div className="field"><label htmlFor="p-badge">شارة على الكارت</label><select id="p-badge" value={d.badge || ''} onChange={set('badge')}><option value="">بدون</option><option value="new">جديد</option><option value="sale">خصم</option></select></div>
            </div>
          </div>
          <div className="a-card">
            <h3>السعر والمخزون</h3>
            <div className="a-fields">
              {F('price', 'السعر (ج.م)', { type: 'number', required: true, min: 0, step: '0.01', inputMode: 'decimal' })}
              {F('old_price', 'السعر قبل الخصم (اختياري)', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' })}
              {F('stock', 'الكمية المتاحة', { type: 'number', min: 0, inputMode: 'numeric' })}
              {F('sort', 'ترتيبه في الموقع (الأصغر الأول)', { type: 'number', inputMode: 'numeric' })}
            </div>
          </div>
          <div className="a-card">
            <h3>الظهور</h3>
            <label className="a-switch"><input type="checkbox" checked={!!d.active} onChange={set('active')} /><span />ظاهر في الموقع</label>
            <label className="a-switch"><input type="checkbox" checked={!!d.featured} onChange={set('featured')} /><span />يظهر في الصفحة الرئيسية</label>
          </div>
          <div className="a-card a-places">
            <h3>يظهر فين كمان؟</h3>
            {!place ? <p className="muted small">جاري التحميل…</p> : <>
              {[['new', 'في تبويب «وصل حديثًا»'], ['best', 'في تبويب «الأكثر مبيعًا»'], ['sale', 'في تبويب «عليها خصم»'], ['deal', 'في «حيطة العروض» وصفحة العروض']].map(([k, l]) => (
                <label key={k} className="a-switch"><input type="checkbox" checked={!!place[k]} onChange={(e) => setPlace({ ...place, [k]: e.target.checked })} /><span />{l}</label>))}
              {(place.sale || place.deal) && !(+d.old_price > +d.price) && <p className="a-warn small">علشان الخصم يبان للعميل، اكتبي «السعر قبل الخصم» أعلى من السعر.</p>}
              <p className="muted small">التبويب اللي مفيهوش ولا منتج متعلّم بيشتغل تلقائي.</p>
            </>}
          </div>
        </div>
      </div>
      <div className="a-card">
        <h3>الوصف</h3>
        <div className="a-fields two">
          <div className="field"><label htmlFor="p-da">بالعربي</label><textarea id="p-da" rows="5" value={d.desc_ar} onChange={set('desc_ar')} /></div>
          <div className="field"><label htmlFor="p-de">بالإنجليزي</label><textarea id="p-de" rows="5" dir="ltr" value={d.desc_en} onChange={set('desc_en')} /></div>
        </div>
      </div>
      <div className="a-card">
        <h3>المواصفات</h3>
        {d.specs.length > 0 && (
          <div className="a-specs">
            <span>الخاصية</span><span>Property</span><span>القيمة</span><span>Value</span><span />
            {d.specs.map((s, i) => (
              <div key={i} className="a-spec">
                {['k_ar', 'k_en', 'v_ar', 'v_en'].map((k) => <input key={k} dir={k.endsWith('en') ? 'ltr' : 'rtl'} value={s[k] || ''} onChange={(e) => setSpec(i, k, e.target.value)} aria-label={{ k_ar: 'الخاصية', k_en: 'Property', v_ar: 'القيمة', v_en: 'Value' }[k]} />)}
                <button type="button" className="a-icon-btn" onClick={() => setD((x) => ({ ...x, specs: x.specs.filter((_, n) => n !== i) }))} aria-label="امسحي الخاصية"><Icon n="trash" s={17} /></button>
              </div>))}
          </div>)}
        <button type="button" className="a-btn sm" onClick={() => setD((x) => ({ ...x, specs: [...x.specs, {}] }))}><Icon n="plus" s={16} />ضيفي خاصية</button>
      </div>
      <div className="a-card">
        <h3>رابط المنتج</h3>
        <div className="field" style={{ maxWidth: 480 }}><label htmlFor="p-slug">بيتكتب في آخر اللينك — حروف إنجليزي وشرطات (فاضي = من الاسم الإنجليزي)</label><input id="p-slug" dir="ltr" value={d.slug} onChange={set('slug')} placeholder={slugify(d.name_en) || 'fastening-tool-red'} /></div>
      </div>
      <div className="a-savebar">
        <span className="muted">{dirty ? 'فيه تعديلات ما اتحفظتش' : 'كل حاجة متحفظة'}</span>
        {!isNew && <SureButton onYes={del}>حذف المنتج</SureButton>}
        {!isNew && <button type="button" className="a-btn" onClick={() => onDone(false, { ...d, id: undefined, slug: '', name_ar: `${d.name_ar} (نسخة)` })}><Icon n="copy" s={16} />نسخة منه</button>}
        <button type="button" className="a-btn" onClick={back}>رجوع</button>
        <button className="a-btn primary" disabled={saving || (!dirty && !isNew)}>{saving ? 'جاري الحفظ…' : isNew ? 'ضيفي المنتج' : 'احفظي'}</button>
      </div>
    </form>
  )
}

export default function Products({ data, api, msg }) {
  const { products, reloadProducts } = data
  const [edit, setEdit] = useState(undefined)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const list = useMemo(() => {
    const k = fold(q.trim())
    return products.filter((p) => (!cat || p.category === cat) && (!k || fold(`${p.name_ar} ${p.name_en} ${p.slug}`).includes(k)))
  }, [products, q, cat])

  const toggle = async (p) => {
    try { await api(`/rest/v1/products?id=eq.${p.id}`, { method: 'PATCH', body: { active: !p.active }, headers: { Prefer: 'return=minimal' } }); reloadProducts(); msg(p.active ? 'المنتج اتخفى من الموقع.' : 'المنتج بقى ظاهر في الموقع.', true) } catch (e) { msg(e.message) }
  }
  if (edit !== undefined) return <Editor key={edit?.id || edit?.name_ar || 'new'} api={api} msg={msg} p={edit} all={products} onDone={(changed, copy) => { if (changed) reloadProducts(); setEdit(copy || undefined) }} />
  const stock = (n) => n <= 0 ? <span className="a-pill st-cancelled">خلص</span> : n <= 3 ? <span className="a-pill st-confirmed">{n.toLocaleString('ar-EG')} بس</span> : n.toLocaleString('ar-EG')
  return (
    <>
      <div className="a-toolbar">
        <Search value={q} set={setQ} placeholder="دوّري على منتج" />
        <select className="a-select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="القسم"><option value="">كل الأقسام</option>{Object.entries(CATS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button className="a-btn primary" onClick={() => setEdit(null)}><Icon n="plus" s={18} />منتج جديد</button>
      </div>
      {!products.length ? <Empty icon="products" title="مفيش منتجات في قاعدة البيانات">الموقع دلوقتي بيعرض المنتجات الأساسية اللي في الكود. ضيفي منتج عشان تتحكمي فيه من هنا.</Empty>
        : !list.length ? <Empty icon="search" title="مفيش منتج بالاسم ده" /> : (
        <div className="a-card flush">
          <table className="a-table">
            <thead><tr><th /><th>المنتج</th><th className="hide-s">القسم</th><th>السعر</th><th>المخزون</th><th className="hide-s">اتباع</th><th>ظاهر</th></tr></thead>
            <tbody>{list.map((p) => (
              <tr key={p.id} className="click" tabIndex={0} onClick={() => setEdit(p)} onKeyDown={(e) => e.key === 'Enter' && setEdit(p)}>
                <td className="a-tdimg"><span className="a-thumb">{p.images?.[0] ? <img src={p.images[0]} alt="" /> : <Icon n="box" />}</span></td>
                <td><b>{p.name_ar}</b><small>{(p.images?.length || 0).toLocaleString('ar-EG')} صورة{p.featured ? ' — في الرئيسية' : ''}</small></td>
                <td className="hide-s">{CATS[p.category] || p.category}</td>
                <td><b>{money(p.price)}</b>{p.old_price ? <small><s>{money(p.old_price)}</s></small> : null}</td>
                <td>{stock(+p.stock || 0)}</td>
                <td className="hide-s">{(+p.sold || 0).toLocaleString('ar-EG')}</td>
                <td onClick={(e) => e.stopPropagation()}><label className="a-switch bare" title={p.active ? 'ظاهر — دوسي عشان تخفيه' : 'مخفي — دوسي عشان يظهر'}><input type="checkbox" checked={!!p.active} onChange={() => toggle(p)} aria-label={`${p.name_ar} ظاهر في الموقع`} /><span /></label></td>
              </tr>))}</tbody>
          </table>
        </div>)}
    </>
  )
}
