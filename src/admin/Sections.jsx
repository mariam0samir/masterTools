// الأقسام: الترتيب + الظهور + منتجات كل قسم — و«حيطة العروض»
import { useState } from 'react'
import { HOME_SECTIONS, PICKABLE, orderSections } from '../data/hero'
import { Icon, money, SureButton, toLocalInput } from './ui'
import { DICT } from '../lib/dict'

const LABEL = Object.fromEntries(HOME_SECTIONS)
const Thumb = ({ p }) => <span className="a-thumb sm">{p?.images?.[0] ? <img src={p.images[0]} alt="" /> : <Icon n="box" />}</span>

/* الكلام اللي في كل سكشن (مفاتيح القاموس) — التعديل بيتحفظ في settings.texts */
const R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
export const SEC_TEXTS = {
  intro: ['home.x1', 'home.x2', 'hm.1'],
  products: ['tabs.title', 'home.x6'],
  services: R(9, 16).map((n) => `home.l${n}`),
  tagline: ['tagline'],
  offer: ['home.x5', 'hm.big1', 'hm.big2', 'deal.cta', 'deal.ends'],
  deals: ["dw.1", "dw.2", "dw.3", "dw.4", "dw.5", "dw.6", "dw.7", "dw.8", "dw.9", "dw.10", "dw.11", "dw.12", "dw.13", "dw.14"],
  cartoon: ['tk.k', 'tk.t', 'tk.p', 'tk.b', 'tk.tak', 'tk.a1', 'tk.a2', 'tkx.1'],
  showcase: ['show.eyebrow', 'show.title', 'show.cta'],
  fasten: R(1, 7).map((n) => `fasten.x${n}`),
  story: ['story.title', ...[1, 2, 3].flatMap((n) => [`story.${n}.t`, `story.${n}.p`])],
  unpack: ['unpack.x2', 'unpack.x3', 'unpack.x5', ...R(1, 5).map((n) => `unpack.i${n}`)],
  spotlight: ['spotEyebrow'],
  gallery: ['gal.title'],
  why: ['why.title', 'sec.x2', 'sec.x3', 'why.2.t', 'sec.x4', 'why.3.t', 'why.3.p', 'sec.x5'],
  cta: ['cta.title', 'cta.p', 'sec.x6', 'sec.x7', 'sec.x8'],
  offersPage: ['of.k', 'of.t1', 'of.t2', 'of.top', 'of.all', 'of.cmp', 'of.s1.t', 'of.s1.p', 'of.s2.t', 'of.s2.p', 'of.s3.t', 'of.s3.p', 'of.empty.t', 'of.empty.p', 'ofp.1', 'ofp.2', 'ofp.3', 'ofp.4', 'ofp.5', 'ofp.6', 'ofp.7', 'ofp.8', 'ofp.9', 'ofp.10', 'ofp.11', 'ofp.12', 'ofp.13', 'ofp.14', 'ofp.15', 'ofp.16', 'ofp.17', 'ofp.18', 'ofp.19', 'ofp.20', 'ofp.21', 'ofp.22', 'ofp.23', 'ofp.24', 'ofp.25', 'ofp.26', 'ofp.27', 'ofp.28', 'ofp.29', 'ofp.30'],
  contactPage: ["cx.1", "cx.2", "cx.3", "cx.4", "cx.5", "cx.6", "cx.7", "cx.8", "cx.t1", "cx.t2", "cx.t3", "cx.t4"],
}
const short = (x) => (String(x).length > 60 ? `${String(x).slice(0, 60)}…` : String(x))
export function TextsEditor({ keys, texts, setTexts }) {
  const val = (l, k) => texts?.[l]?.[k] ?? ''
  const set = (l, k, v) => {
    const side = { ...(texts?.[l] || {}) }
    if (v.trim()) side[k] = v; else delete side[k]
    setTexts({ ...(texts || {}), [l]: side })
  }
  const long = (k) => String(DICT.ar[k] || '').length > 50
  return (
    <div className="a-texts">
      <p className="muted small">اكتبي الكلام الجديد. الخانة الفاضية = الكلام الأصلي (مكتوب فيها باهت).</p>
      {keys.map((k) => (
        <div key={k} className="a-trow">
          <span className="a-tlabel" title={DICT.ar[k]}>{short(DICT.ar[k] || k)}</span>
          {['ar', 'en'].map((l) => {
            const P = { value: val(l, k), placeholder: DICT[l][k] || '', onChange: (e) => set(l, k, e.target.value), dir: l === 'en' ? 'ltr' : 'rtl', 'aria-label': `${DICT.ar[k] || k} — ${l === 'ar' ? 'عربي' : 'English'}` }
            return long(k) ? <textarea key={l} rows="2" {...P} /> : <input key={l} {...P} />
          })}
          {(val('ar', k) || val('en', k)) && <button type="button" className="a-link" onClick={() => setTexts({ ...(texts || {}), ar: Object.fromEntries(Object.entries(texts?.ar || {}).filter(([x]) => x !== k)), en: Object.fromEntries(Object.entries(texts?.en || {}).filter(([x]) => x !== k)) })}>رجّعي الأصلي</button>}
        </div>))}
    </div>
  )
}

/* صور الأقسام اللي ممكن تتغيّر (بتتحفظ في home.imgs) */
export const SEC_IMGS = {
  intro: [['intro', 'المسدس اللي بيظهر لحد ما الفيديو يحمل', '/img/red-1200.webp']],
  offer: [['offer', 'صورة البانر', '/img/kit-red-cut.webp']],
  fasten: [['fasten', 'المسدس', '/img/red-1200.webp']],
  story: [['story', 'صورة القصة', '/img/red-1200.webp']],
  unpack: [['unpack.case', 'الشنطة مقفولة', '/img/case-red-cut.webp'], ['unpack.open', 'الشنطة مفتوحة', '/img/kit-red-cut.webp'], ['unpack.gun', 'المسدس', '/img/red-1200.webp'], ['unpack.glasses', 'النظارة', '/img/glasses-cut.webp'], ['unpack.parts', 'القطع', '/img/parts2-cut.webp'], ['unpack.brush', 'الفرشة', '/img/brush-cut.webp'], ['unpack.bottle', 'الزجاجة', '/img/bottle-cut.webp']],
}
export function ImgsEditor({ slots, imgs, setImgs, upload }) {
  const [busy, setBusy] = useState('')
  const pick = (slot) => async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
    setBusy(slot)
    try { const url = await upload(f); setImgs({ ...(imgs || {}), [slot]: url }) } finally { setBusy('') }
  }
  return (
    <div className="a-texts">
      <p className="muted small">الأفضل صورة PNG خلفيتها شفافة (مقصوصة). بعد ما ترفعي دوسي «احفظي».</p>
      <div className="a-imgslots">{slots.map(([slot, label, def]) => (
        <figure key={slot} className="a-imgslot">
          <div className="a-imgbox"><img src={imgs?.[slot] || def} alt="" /></div>
          <figcaption>{label}{imgs?.[slot] && <small> — متغيّرة</small>}</figcaption>
          <div className="a-row">
            <label className="a-btn sm"><Icon n="upload" s={16} />{busy === slot ? 'جاري الرفع…' : 'غيّري'}<input type="file" accept="image/*" hidden onChange={pick(slot)} disabled={!!busy} /></label>
            {imgs?.[slot] && <button type="button" className="a-link" onClick={() => { const x = { ...imgs }; delete x[slot]; setImgs(x) }}>رجّعي الأصلية</button>}
          </div>
        </figure>))}</div>
    </div>
  )
}

/* تبويبات «منتجاتنا»: لو مختارتيش حاجة بتشتغل تلقائي */
const TAB_PICKS = [
  ['new', 'وصل حديثًا', 'آخر المنتجات اللي اتضافت'],
  ['best', 'الأكثر مبيعًا', 'حسب عدد القطع اللي اتباعت'],
  ['sale', 'عليها خصم', 'أي منتج ليه سعر قبل الخصم أعلى من سعره'],
]

/* اختيار منتجات قسم */
function Picker({ cfg, value, set, products }) {
  const chosen = value.map((s) => products.find((p) => p.slug === s)).filter(Boolean)
  const toggle = (slug) => set(cfg.many ? (value.includes(slug) ? value.filter((x) => x !== slug) : [...value, slug]) : (value[0] === slug ? [] : [slug]))
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set(a) }
  return (
    <div className="a-picker">
      <p className="muted small">{value.length ? (cfg.many ? 'المنتجات دي بس هي اللي هتظهر، بنفس الترتيب ده.' : 'المنتج ده هو اللي هيظهر.') : `دلوقتي تلقائي: ${cfg.auto}. اختاري ${cfg.many ? 'منتجات' : 'منتج'} عشان تتحكمي فيه.`} {cfg.hint || ''}</p>
      {cfg.many && chosen.length > 0 && (
        <ol className="a-chosen">{chosen.map((p, i) => (
          <li key={p.slug}><Thumb p={p} /><span>{p.name_ar}</span>
            <button type="button" className="a-icon-btn sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="لفوق">↑</button>
            <button type="button" className="a-icon-btn sm" onClick={() => move(i, 1)} disabled={i === chosen.length - 1} aria-label="لتحت">↓</button>
            <button type="button" className="a-icon-btn sm" onClick={() => toggle(p.slug)} aria-label="شيليه"><Icon n="close" s={15} /></button>
          </li>))}</ol>)}
      <div className="a-pgrid">{products.map((p) => {
        const on = value.includes(p.slug)
        return (
          <button type="button" key={p.slug} className={`a-pchip${on ? ' on' : ''}`} onClick={() => toggle(p.slug)} aria-pressed={on}>
            <Thumb p={p} /><span>{p.name_ar}{!p.active && <small> (مخفي)</small>}</span>{on && <em>✓</em>}
          </button>)
      })}</div>
      {value.length > 0 && <button type="button" className="a-link" onClick={() => set([])}>رجّعيه تلقائي</button>}
    </div>
  )
}

/* قايمة الأقسام في «الصفحة الرئيسية» */
export function SectionsEditor({ h, setH, products, texts, setTexts, upload }) {
  const [open, setOpen] = useState('')
  const [txt, setTxt] = useState('')
  const [im, setIm] = useState('')
  const order = orderSections(h.order)
  const hidden = h.hidden || []
  const picks = h.picks || {}
  const move = (i, d) => { const a = [...order]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setH({ ...h, order: a }) }
  const show = (k, v) => setH({ ...h, hidden: v ? hidden.filter((x) => x !== k) : [...hidden, k] })
  const setPick = (k, v) => setH({ ...h, picks: { ...picks, [k]: v } })
  return (
    <ol className="a-sections">{order.map((k, i) => {
      const cfg = PICKABLE[k]; const n = (picks[k] || []).length
      return (
        <li key={k} className={hidden.includes(k) ? 'off' : ''}>
          <div className="a-srow">
            <span className="a-snum">{(i + 1).toLocaleString('ar-EG')}</span>
            <div className="a-sarrows">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${LABEL[k]} لفوق`}>↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label={`${LABEL[k]} لتحت`}>↓</button>
            </div>
            <b className="a-sname">{LABEL[k]}</b>
            {cfg?.note && <small className="muted">{cfg.note}</small>}
            {cfg && !cfg.note && (
              <button type="button" className={`a-btn sm${open === k ? ' primary' : ''}`} onClick={() => setOpen(open === k ? '' : k)}>
                <Icon n="products" s={16} />{n ? `${n.toLocaleString('ar-EG')} ${cfg.many ? 'منتجات' : 'منتج'}` : 'المنتجات: تلقائي'}
              </button>)}
            {SEC_TEXTS[k] && <button type="button" className={`a-btn sm${txt === k ? ' primary' : ''}`} onClick={() => setTxt(txt === k ? '' : k)}><Icon n="text" s={16} />الكلام</button>}
            {SEC_IMGS[k] && <button type="button" className={`a-btn sm${im === k ? ' primary' : ''}`} onClick={() => setIm(im === k ? '' : k)}><Icon n="image" s={16} />الصور</button>}
            <label className="a-switch" title={hidden.includes(k) ? 'مخفي' : 'ظاهر'}><input type="checkbox" checked={!hidden.includes(k)} onChange={(e) => show(k, e.target.checked)} aria-label={`${LABEL[k]} ظاهر`} /><span /></label>
          </div>
          {open === k && cfg && <Picker cfg={cfg} value={picks[k] || []} set={(v) => setPick(k, v)} products={products} />}
          {k === 'products' && (
            <div className="a-tabpicks">
              {TAB_PICKS.map(([tk, name, auto]) => {
                const key = `products_${tk}`; const c = (picks[key] || []).length
                return (
                  <div key={tk}>
                    <button type="button" className={`a-btn sm${open === key ? ' primary' : ''}`} onClick={() => setOpen(open === key ? '' : key)}>
                      تبويب «{name}»: {c ? `${c.toLocaleString('ar-EG')} منتجات` : 'تلقائي'}
                    </button>
                    {open === key && <Picker cfg={{ many: true, auto }} value={picks[key] || []} set={(v) => setPick(key, v)} products={products} />}
                  </div>)
              })}
            </div>)}
          {txt === k && <TextsEditor keys={SEC_TEXTS[k]} texts={texts} setTexts={setTexts} />}
          {im === k && <ImgsEditor slots={SEC_IMGS[k]} imgs={h.imgs} setImgs={(v) => setH((x) => ({ ...x, imgs: v }))} upload={upload} />}
        </li>)
    })}</ol>
  )
}

/* «حيطة العروض» في «العروض والشحن» */
export function DealsEditor({ deals, setDeals, products, api, msg, reloadProducts }) {
  const items = deals.items || []
  const [add, setAdd] = useState('')
  const [price, setPrice] = useState({})
  const setItem = (i, k, v) => setDeals({ ...deals, items: items.map((x, n) => (n === i ? { ...x, [k]: v } : x)) })
  const F = (k, label, ph, ltr) => <div className="field"><label>{label}</label><input dir={ltr ? 'ltr' : undefined} value={deals[k] || ''} placeholder={ph} onChange={(e) => setDeals({ ...deals, [k]: e.target.value })} /></div>
  const patch = async (p, body, ok) => {
    try { await api(`/rest/v1/products?id=eq.${p.id}`, { method: 'PATCH', body, headers: { Prefer: 'return=minimal' } }); await reloadProducts(); msg(ok, true) } catch (e) { msg(e.message) }
  }
  const apply = (p) => {
    const v = +price[p.slug]
    if (!(v > 0)) { msg('اكتبي سعر العرض الأول.'); return }
    const base = p.old_price > p.price ? +p.old_price : +p.price
    if (v >= base) { msg(`سعر العرض لازم يكون أقل من السعر الأصلي (${money(base)}).`); return }
    patch(p, { price: v, old_price: base }, `بقى ${money(v)} بدل ${money(base)} — في الموقع والسلة.`)
  }
  const restore = (p) => patch(p, { price: +p.old_price, old_price: null }, `رجع لسعره الأصلي ${money(p.old_price)}.`)
  const free = products.filter((p) => !items.some((x) => x.slug === p.slug))
  return (
    <>
      <label className="a-switch"><input type="checkbox" checked={deals.active !== false} onChange={(e) => setDeals({ ...deals, active: e.target.checked })} /><span />السكشن ظاهر في الصفحة الرئيسية</label>
      <div className="a-fields two">
        {F('kicker_ar', 'الكلمة اللي فوق (عربي)', 'لفترة محدودة')}{F('kicker_en', 'الكلمة اللي فوق (إنجليزي)', 'Limited time', true)}
        {F('title_ar', 'العنوان (عربي)', 'حيطة العروض')}{F('title_en', 'العنوان (إنجليزي)', 'The deals wall', true)}
        {F('sub_ar', 'سطر تحت العنوان (عربي)', 'كل تيكيت عليه السعر قبل وبعد، والفرق اللي هتوفّره.')}{F('sub_en', 'سطر تحت العنوان (إنجليزي)', '', true)}
      </div>
      <h3 style={{ marginTop: 8 }}>المنتجات اللي عليها عرض ({items.length.toLocaleString('ar-EG')})</h3>
      {!items.length && <p className="muted small">مفيش منتجات مختارة، فالسكشن بيعرض العروض الأساسية (الطقم الكامل، والمسدس الأصفر، والبرتقالي) + أي منتج عليه خصم. أول ما تضيفي منتج هنا، اللي هنا بس هو اللي بيظهر.</p>}
      <div className="a-deals">{items.map((x, i) => {
        const p = products.find((y) => y.slug === x.slug)
        const on = p && p.old_price > p.price
        return (
          <div key={x.slug} className="a-deal">
            <div className="a-dealtop">
              <Thumb p={p} />
              <div><b>{p?.name_ar || x.slug}</b>
                <small className="muted">{p ? (on ? <>دلوقتي {money(p.price)} بدل <s>{money(p.old_price)}</s></> : <>سعره {money(p.price)} — من غير خصم لسه</>) : 'المنتج ده مش موجود'}</small></div>
              <SureButton className="a-btn sm danger" onYes={() => setDeals({ ...deals, items: items.filter((_, n) => n !== i) })}>شيليه</SureButton>
            </div>
            {p && (
              <div className="a-row">
                <div className="field" style={{ width: 170 }}><label>سعر العرض</label><input type="number" min="0" inputMode="decimal" value={price[p.slug] ?? ''} placeholder={on ? String(p.price) : ''} onChange={(e) => setPrice({ ...price, [p.slug]: e.target.value })} /></div>
                <button type="button" className="a-btn sm" style={{ alignSelf: 'end' }} onClick={() => apply(p)}>طبّقي السعر</button>
                {on && <button type="button" className="a-btn sm" style={{ alignSelf: 'end' }} onClick={() => restore(p)}>رجّعي السعر الأصلي</button>}
              </div>)}
            <div className="a-fields two">
              <div className="field"><label>الكلمة على التيكيت (فاضي = «خصم %»)</label><input value={x.label_ar || ''} placeholder="مثلًا: عرض الشتاء" onChange={(e) => setItem(i, 'label_ar', e.target.value)} /></div>
              <div className="field"><label>بالإنجليزي</label><input dir="ltr" value={x.label_en || ''} onChange={(e) => setItem(i, 'label_en', e.target.value)} /></div>
              <div className="field"><label>العرض ينتهي في (اختياري — بيظهر عداد)</label><input type="datetime-local" value={toLocalInput(x.ends_at)} onChange={(e) => setItem(i, 'ends_at', e.target.value)} /></div>
            </div>
          </div>)
      })}</div>
      {free.length > 0 && (
        <div className="a-row">
          <select className="a-select" value={add} onChange={(e) => setAdd(e.target.value)} aria-label="اختاري منتج"><option value="">اختاري منتج…</option>{free.map((p) => <option key={p.slug} value={p.slug}>{p.name_ar}</option>)}</select>
          <button type="button" className="a-btn sm primary" disabled={!add} onClick={() => { setDeals({ ...deals, items: [...items, { slug: add }] }); setAdd('') }}><Icon n="plus" s={16} />ضيفيه للعروض</button>
        </div>)}
      <p className="muted small">«طبّقي السعر» بيغيّر سعر المنتج في الموقع كله على طول (الكارت والسلة والطلب). لما العرض يخلص دوسي «رجّعي السعر الأصلي». التيكيت بيختفي لوحده بعد ميعاد الانتهاء، بس السعر مش بيرجع لوحده.</p>
    </>
  )
}
