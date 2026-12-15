// «SEO وجوجل»: العنوان والوصف اللي بيظهروا في جوجل وفي لينكات واتساب/فيسبوك لكل صفحة ولكل منتج
// بيتحفظوا في settings.seo = { pages: { '/': {title, desc} }, products: { slug: {title, desc} } }
import { useEffect, useState } from 'react'
import { Icon } from './ui'

const PAGES = [
  ['/', 'الصفحة الرئيسية', 'ماستر تولز | مسدسات تثبيت وأطقم — الدفع عند الاستلام', 'متجر ماستر تولز الرسمي: مسدسات تثبيت معدن بشنطة وطقم إصلاح ونظارة أمان، وإكسسوارات وقطع غيار. الدفع عند الاستلام والشحن لكل محافظات مصر.'],
  ['/shop', 'كل المنتجات', 'كل المنتجات | MASTER TOOLS', 'كل منتجات ماستر تولز: مسدسات تثبيت وأطقم في شنطة ونظارات أمان وقطع غيار وإكسسوارات، بالأسعار. الدفع عند الاستلام.'],
  ['/offers', 'العروض', 'العروض | MASTER TOOLS', 'عروض ماستر تولز على مسدسات التثبيت والأطقم: السعر قبل وبعد الخصم والتوفير. الدفع عند الاستلام والشحن لكل المحافظات.'],
  ['/contact', 'تواصل معنا', 'تواصل معانا | MASTER TOOLS', 'تواصل مع ماستر تولز: اسأل عن الأسعار والمواصفات والتوصيل، أو ابعتلنا على واتساب.'],
]

function Count({ n, max }) {
  return <small className={`a-count${n > max ? ' over' : ''}`}>{n.toLocaleString('ar-EG')} / {max.toLocaleString('ar-EG')}</small>
}

// شكل النتيجة في جوجل
function Preview({ url, title, desc }) {
  return (
    <div className="a-serp" dir="rtl">
      <span className="a-serp-url" dir="ltr">{url}</span>
      <b className="a-serp-t">{title.length > 62 ? `${title.slice(0, 60)}…` : title}</b>
      <span className="a-serp-d">{desc.length > 160 ? `${desc.slice(0, 158)}…` : desc}</span>
    </div>
  )
}

function Fields({ id, url, val, def, set }) {
  const title = val.title || '', desc = val.desc || ''
  return (
    <div className="a-seo">
      <div className="field">
        <label htmlFor={`${id}-t`}>العنوان في جوجل <Count n={(title || def[0]).length} max={60} /></label>
        <input id={`${id}-t`} value={title} placeholder={def[0]} onChange={(e) => set({ ...val, title: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor={`${id}-d`}>الوصف تحت العنوان <Count n={(desc || def[1]).length} max={160} /></label>
        <textarea id={`${id}-d`} rows="2" value={desc} placeholder={def[1]} onChange={(e) => set({ ...val, desc: e.target.value })} />
      </div>
      <Preview url={url} title={title || def[0]} desc={desc || def[1]} />
    </div>
  )
}

export default function Seo({ api, msg, data }) {
  const [seo, setSeo] = useState(null)
  const [open, setOpen] = useState('/')
  const [q, setQ] = useState('')
  useEffect(() => {
    api('/rest/v1/settings?select=value&key=eq.seo').then((r) => setSeo(r?.[0]?.value || { pages: {}, products: {} })).catch((e) => { msg(e.message); setSeo({ pages: {}, products: {} }) })
  }, [api, msg])
  if (!seo) return <p className="muted a-pad">جاري التحميل…</p>
  const site = typeof location !== 'undefined' ? location.origin : ''
  const setPage = (path, v) => setSeo({ ...seo, pages: { ...(seo.pages || {}), [path]: v } })
  const setProd = (slug, v) => setSeo({ ...seo, products: { ...(seo.products || {}), [slug]: v } })
  const save = async (e) => {
    e.preventDefault()
    // نشيل الخانات الفاضية
    const clean = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, Object.fromEntries(Object.entries(v || {}).filter(([, x]) => String(x || '').trim()))]).filter(([, v]) => Object.keys(v).length))
    try {
      await api('/rest/v1/settings', { method: 'POST', body: [{ key: 'seo', value: { pages: clean(seo.pages), products: clean(seo.products) } }], headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } })
      msg('اتحفظ — بيظهر في الموقع على طول، وفي معاينة لينكات واتساب/فيسبوك بعد أول رفع للموقع.', true)
    } catch (ex) { msg(ex.message) }
  }
  const prods = (data.products || []).filter((p) => !q || `${p.name_ar} ${p.name_en} ${p.slug}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <form onSubmit={save} className="a-form">
      <div className="a-card">
        <h3>إزاي الموقع بيظهر في جوجل</h3>
        <p className="muted small">كل صفحة وكل منتج ليه عنوان ووصف بيظهروا في نتايج جوجل وفي اللينك لما يتبعت على واتساب أو فيسبوك. لو سيبتي الخانة فاضية بيتكتب تلقائي (مكتوب فيها باهت). الأفضل العنوان أقل من ٦٠ حرف والوصف أقل من ١٦٠، وفيهم الكلام اللي الناس بتدوّر بيه (زي «مسدس تثبيت» و«مسدس مسامير خرسانة»).</p>
        <p className="muted small">الموقع جاهز لجوجل: خريطة الموقع <a href="/sitemap.xml" target="_blank" rel="noreferrer" dir="ltr">/sitemap.xml</a>، وبيانات المنتجات (السعر والتوفر والصور) متجهزة بالشكل اللي جوجل بيفهمه.</p>
      </div>

      <div className="a-card">
        <h3>الصفحات</h3>
        {PAGES.map(([path, name, t, d]) => (
          <div key={path} className="a-seo-row">
            <button type="button" className="a-acc" aria-expanded={open === path} onClick={() => setOpen(open === path ? '' : path)}>
              <h4>{name}</h4><span className="muted small">{seo.pages?.[path]?.title || seo.pages?.[path]?.desc ? 'متعدّل' : 'تلقائي'}</span><b aria-hidden="true">{open === path ? '−' : '+'}</b>
            </button>
            {open === path && <Fields id={`pg${path.replace(/\W/g, '')}`} url={`${site}${path}`} val={seo.pages?.[path] || {}} def={[t, d]} set={(v) => setPage(path, v)} />}
          </div>))}
      </div>

      <div className="a-card">
        <h3>المنتجات</h3>
        <div className="field" style={{ maxWidth: 340 }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="دوّري على منتج…" aria-label="دوّري على منتج" /></div>
        {prods.map((p) => {
          const k = `p:${p.slug}`
          return (
            <div key={p.slug} className="a-seo-row">
              <button type="button" className="a-acc" aria-expanded={open === k} onClick={() => setOpen(open === k ? '' : k)}>
                {p.images?.[0] && <img src={p.images[0]} alt="" className="a-seo-img" />}
                <h4>{p.name_ar}</h4><span className="muted small">{seo.products?.[p.slug]?.title || seo.products?.[p.slug]?.desc ? 'متعدّل' : 'تلقائي'}</span><b aria-hidden="true">{open === k ? '−' : '+'}</b>
              </button>
              {open === k && <Fields id={`p-${p.slug}`} url={`${site}/p/${p.slug}`} val={seo.products?.[p.slug] || {}}
                def={[`${p.name_ar} | MASTER TOOLS`, `${p.desc_ar || ''} السعر: ${Number(p.price || 0).toLocaleString('en')} ج.م. الدفع عند الاستلام.`.slice(0, 170)]} set={(v) => setProd(p.slug, v)} />}
            </div>)
        })}
      </div>

      <div className="a-card">
        <h3>علشان جوجل يلاقي الموقع أسرع</h3>
        <ol className="small a-steps">
          <li>ادخلي <a href="https://search.google.com/search-console" target="_blank" rel="noreferrer">Google Search Console</a> بإيميل الشركة ← Add property ← URL prefix ← اكتبي لينك الموقع.</li>
          <li>اختاري التأكيد بـ «HTML tag» وابعتيلي الكود اللي هيديهولك (أحطه في الموقع).</li>
          <li>من «Sitemaps» اكتبي <code dir="ltr">sitemap.xml</code> ← Submit.</li>
        </ol>
        <a className="a-btn sm" href="https://search.google.com/test/rich-results" target="_blank" rel="noreferrer"><Icon n="ext" s={16} />اختبري صفحة منتج في جوجل</a>
      </div>
      <div className="a-savebar"><span /><button className="a-btn primary">احفظي</button></div>
    </form>
  )
}
