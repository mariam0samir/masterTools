import { useEffect, useMemo, useState } from 'react'
import { CONFIG } from '../lib/config'
import { FALLBACK_SETTINGS } from '../data/defaults'
import { HERO_OPTIONS } from '../data/hero'
import { DICT } from '../lib/dict'
import { SectionsEditor, DealsEditor, TextsEditor, ImgsEditor, SEC_TEXTS, SEC_IMGS } from './Sections'
import { Icon, Pill, money, ago, fullDate, Empty, compress, toLocalInput } from './ui'

/* ---------- نظرة عامة ---------- */
export function Overview({ data, go }) {
  const { orders, messages, products, restock } = data
  const s = useMemo(() => {
    const now = new Date(), today = now.toDateString()
    const live = orders.filter((o) => o.status !== 'cancelled')
    const month = live.filter((o) => { const d = new Date(o.created_at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() })
    return {
      fresh: orders.filter((o) => o.status === 'new').length,
      today: orders.filter((o) => new Date(o.created_at).toDateString() === today).length,
      month: month.reduce((a, o) => a + (+o.total || 0), 0), monthN: month.length,
      ship: orders.filter((o) => o.status === 'confirmed').length,
      unread: messages.filter((m) => !m.is_read).length,
      low: products.filter((p) => p.active && (+p.stock || 0) <= 3).sort((a, b) => a.stock - b.stock),
    }
  }, [orders, messages, products])
  const n = (x) => x.toLocaleString('ar-EG')
  return (
    <div className="a-over">
      <div className="a-kpis">
        <button className="a-kpi hot" onClick={() => go('orders')}><span>طلبات جديدة مستنية</span><b>{n(s.fresh)}</b><small>{s.today ? `${n(s.today)} النهارده` : 'مفيش طلبات النهارده لسه'}</small></button>
        <button className="a-kpi" onClick={() => go('orders')}><span>متأكدة ومستنية الشحن</span><b>{n(s.ship)}</b><small>اتصلتي بيهم وجاهزين</small></button>
        <div className="a-kpi"><span>مبيعات الشهر ده</span><b>{money(s.month)}</b><small>{n(s.monthN)} طلب من غير الملغي</small></div>
        <button className="a-kpi" onClick={() => go('messages')}><span>رسايل مش مقروءة</span><b>{n(s.unread)}</b><small>من صفحة «تواصل معانا»</small></button>
      </div>
      <div className="a-split">
        <div className="a-card flush">
          <div className="a-cardhead"><h3>آخر الطلبات</h3><button className="a-link" onClick={() => go('orders')}>كل الطلبات</button></div>
          {!orders.length ? <Empty icon="orders" title="مفيش طلبات لسه" /> : (
            <ul className="a-recent">{orders.slice(0, 6).map((o) => (
              <li key={o.id}><button onClick={() => go('orders', o)}>
                <span><b>{o.name}</b><small>#{o.order_number} — {o.governorate} — {ago(o.created_at)}</small></span>
                <span className="end"><b>{money(o.total)}</b><Pill s={o.status} /></span>
              </button></li>))}</ul>)}
        </div>
        <div className="a-stack">
          <div className="a-card flush">
            <div className="a-cardhead"><h3>منتجات قربت تخلص</h3><button className="a-link" onClick={() => go('products')}>المنتجات</button></div>
            {!s.low.length ? <p className="a-pad muted">كل المنتجات الظاهرة فيها مخزون كفاية.</p> : (
              <ul className="a-recent">{s.low.slice(0, 5).map((p) => (
                <li key={p.id}><button onClick={() => go('products')}>
                  <span className="a-thumb sm">{p.images?.[0] ? <img src={p.images[0]} alt="" /> : <Icon n="box" />}</span>
                  <span><b>{p.name_ar}</b></span>
                  <span className="end">{+p.stock <= 0 ? <span className="a-pill st-cancelled">خلص</span> : <span className="a-pill st-confirmed">{n(+p.stock)} بس</span>}</span>
                </button></li>))}</ul>)}
          </div>
          {restock.length > 0 && (
            <button className="a-card a-tip" onClick={() => go('restock')}>
              <b>{n(restock.length)} عميل مستني منتج يتوفّر</b><small>شوفي مين وكلّميهم لما المخزون ينزل</small>
            </button>)}
        </div>
      </div>
    </div>
  )
}

/* ---------- طلبات التوفير ---------- */
export function Restock({ data }) {
  const { restock, products } = data
  const name = (id) => products.find((p) => p.id === id || p.slug === id)?.name_ar || id
  if (!restock.length) return <Empty icon="bell" title="مفيش حد مستني منتج">لما منتج يخلص والعميل يسيب رقمه عشان تكلميه لما يتوفّر، هيظهر هنا.</Empty>
  return (
    <div className="a-card flush"><table className="a-table">
      <thead><tr><th>المنتج</th><th>الموبايل</th><th>من إمتى</th></tr></thead>
      <tbody>{restock.map((r) => (
        <tr key={r.id}><td><b>{name(r.product_id)}</b></td><td><a href={`https://wa.me/2${r.phone}`} target="_blank" rel="noreferrer" dir="ltr">{r.phone}</a></td><td className="muted" title={fullDate(r.created_at)}>{ago(r.created_at)}</td></tr>))}</tbody>
    </table></div>
  )
}

/* ---------- الإعدادات: تحميل وحفظ مفتاح واحد ---------- */
function useSetting(api, msg, key) {
  const [v, setV] = useState(null)
  useEffect(() => {
    api(`/rest/v1/settings?select=value&key=eq.${key}`).then((r) => setV(structuredClone(r?.[0]?.value ?? FALLBACK_SETTINGS[key] ?? {}))).catch((e) => msg(e.message))
  }, [api, msg, key])
  const save = async (value) => {
    try { await api('/rest/v1/settings', { method: 'POST', body: [{ key, value }], headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }); msg('اتحفظ — هيظهر في الموقع أول ما الصفحة تتحدّث.', true) } catch (ex) { msg(ex.message) }
  }
  return [v, setV, save]
}
async function uploadFile(api, file, image) {
  const blob = image ? await compress(file) : file
  const ext = image ? 'webp' : (file.name.split('.').pop() || 'bin').toLowerCase()
  const name = `site/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  await api(`/storage/v1/object/products/${name}`, { method: 'POST', body: blob, raw: true, headers: { 'Content-Type': image ? 'image/webp' : file.type || 'application/octet-stream', 'cache-control': '31536000' } })
  return `${CONFIG.SUPABASE_URL}/storage/v1/object/public/products/${name}`
}
async function saveMany(api, msg, rows) {
  try { await api('/rest/v1/settings', { method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }); msg('اتحفظ — هيظهر في الموقع أول ما الصفحة تتحدّث.', true) } catch (ex) { msg(ex.message) }
}
function MailTest({ msg }) {
  const [st, setSt] = useState({})
  const run = async (route) => {
    setSt((x) => ({ ...x, [route]: 'busy' }))
    try {
      const { testEmailRoute } = await import('../lib/sendMessage')
      await testEmailRoute(route)
      setSt((x) => ({ ...x, [route]: 'ok' }))
    } catch (ex) {
      const m = String(ex.message || '')
      const act = /activat/i.test(m)
      setSt((x) => ({ ...x, [route]: act ? 'activate' : 'err:' + m }))
      if (!act) msg(m)
    }
  }
  const S = ({ r }) => {
    const v = st[r]
    if (v === 'ok') return <p className="a-good small">اتبعت ✓ — شوفي الإيميل (ولو مش لاقياه شوفي Spam).</p>
    if (v === 'activate') return <p className="a-warn small">محتاج تفعيل: افتحي إيميل {CONFIG.FORM_EMAIL || ''} هتلاقي رسالة من FormSubmit عنوانها «Activate Form» ← دوسي <b>Activate Form</b>، وبعدين جرّبي تاني.</p>
    if (v?.startsWith?.('err:')) return <p className="a-warn small">ماتبعتش: {v.slice(4)}</p>
    return null
  }
  return (
    <div className="a-card">
      <h3>الإيميلات اللي بيوصلك عليها الطلبات والرسايل</h3>
      <p className="muted small">الطلبات بتتبعت بـ EmailJS (أول ٢٠٠ إيميل في الشهر ببلاش). لو الـ ٢٠٠ خلصوا أو EmailJS وقع، الموقع بيبعت لوحده بالإيميل الاحتياطي (FormSubmit) على <b dir="ltr">{CONFIG.FORM_EMAIL}</b>. والطلب في الحالتين متسجّل في «الطلبات» هنا.</p>
      <div className="a-mailtests">
        <div><b>١. EmailJS (الأساسي)</b><button type="button" className="a-btn sm" disabled={st.main === 'busy'} onClick={() => run('main')}>{st.main === 'busy' ? 'جاري الإرسال…' : 'ابعتي إيميل تجربة'}</button><S r="main" /></div>
        <div><b>٢. الإيميل الاحتياطي (FormSubmit)</b><button type="button" className="a-btn sm" disabled={st.backup === 'busy'} onClick={() => run('backup')}>{st.backup === 'busy' ? 'جاري الإرسال…' : 'ابعتي إيميل تجربة'}</button><S r="backup" /></div>
      </div>
      <p className="muted small">أول مرة الاحتياطي بيحتاج تفعيل مرة واحدة: بعد ما تدوسي التجربة هيوصلك إيميل «Activate Form» ← دوسي التفعيل. اعملي التجربة دي من الموقع الحقيقي (Vercel) مش من localhost، علشان التفعيل بيتربط باسم الموقع.</p>
    </div>
  )
}
const CONTACT_KEYS = ['ct.title', ...SEC_TEXTS.contactPage, 'ct.wa', 'ct.message', 'ct.send', 'ct.sending', 'ct.ok', 'ct.err']
const Loading = () => <p className="muted a-pad">جاري التحميل…</p>
const Save = ({ children = 'احفظي', disabled }) => <div className="a-savebar"><span /><button className="a-btn primary" disabled={disabled}>{children}</button></div>

/* ---------- كلام باقي صفحات الموقع (مترتب حسب الصفحة) ---------- */
const PAGE_TEXTS = [
  ['القائمة اللي فوق والفوتر', ['home', 'shop', 'offers', 'contact', 'search', 'searchTitle', 'search.none', 'search.all', 'menu', 'quickLinks', 'kits', 'fastening', 'ftr.about', 'footer.x1', 'sv.ship', 'sv.wa', 'ftr.rights', 'totop']],
  ['صفحة المتجر', ['shop.title', 'shop.x1', 'shop.count', 'shop.filters', 'shop.cat', 'shop.sort', 'sort.default', 'sort.low', 'sort.high', 'shop.wish', 'shop.none']],
  ['كارت المنتج', ['card.x1', 'new', 'addToCart', 'added', 'wishlist']],
  ['صفحة المنتج', ['product.x1', 'product.x2', 'product.x3', 'product.x4', 'product.x5', 'product.x6', 'product.x7', 'buyNow', 'qty', 'specs', 'shipping', 'shipText', 'share', 'outText', 'notify', 'notifyPh', 'notifyOk', 'faq', 'q1', 'a1', 'q2', 'a2', 'related']],
  ['السلة', ['cart', 'emptyCart', 'emptyCartText', 'subtotal', 'shipNote', 'checkout', 'continue', 'remove', 'shopNow']],
  ['صفحة إتمام الطلب', ['co.title', 'checkout.x1', 'co.info', 'name', 'phone', 'gov', 'choose', 'city', 'address', 'notes', 'co.pay', 'cod', 'co.summary', 'co.shipping', 'co.total', 'place', 'placing', 'co.empty']],
  ['بعد ما الطلب يتبعت والأخطاء', ['ok.t', 'ok.p', 'err.req', 'err.phone', 'err.send']],
]
export function SiteTexts({ api, msg }) {
  const [tx, setTx] = useSetting(api, msg, 'texts')
  const [open, setOpen] = useState(0)
  if (!tx) return <Loading />
  const changed = (keys) => keys.filter((k) => tx.ar?.[k] || tx.en?.[k]).length
  return (
    <form onSubmit={(e) => { e.preventDefault(); saveMany(api, msg, [{ key: 'texts', value: tx }]) }} className="a-form">
      <p className="muted">كلام الصفحة الرئيسية بيتعدّل من «الصفحة الرئيسية» (زرار «الكلام» جنب كل قسم)، وصفحة العروض من «العروض والشحن»، وصفحة تواصل معنا من «بيانات التواصل».</p>
      {PAGE_TEXTS.map(([name, keys], i) => {
        const ks = keys.filter((k) => DICT.ar[k]); const n = changed(ks)
        return (
          <div className="a-card" key={name}>
            <button type="button" className="a-acc" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              <h3>{name}</h3><span className="muted small">{n ? `${n.toLocaleString('ar-EG')} متعدّل` : `${ks.length.toLocaleString('ar-EG')} جملة`}</span><b aria-hidden="true">{open === i ? '−' : '+'}</b>
            </button>
            {open === i && <TextsEditor keys={ks} texts={tx} setTexts={setTx} />}
          </div>)
      })}
      <Save />
    </form>
  )
}

/* ---------- الصفحة الرئيسية ---------- */
export function HomePage({ api, msg, data }) {
  const [h, setH] = useSetting(api, msg, 'home')
  const [tx, setTx] = useSetting(api, msg, 'texts')
  const [busy, setBusy] = useState('')
  if (!h || !tx) return <Loading />
  const save = async () => {
    try { await api('/rest/v1/settings', { method: 'POST', body: [{ key: 'home', value: h }, { key: 'texts', value: tx }], headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }); msg('اتحفظ — هيظهر في الموقع أول ما الصفحة تتحدّث.', true) } catch (ex) { msg(ex.message) }
  }
  const up = (field, image) => async (e) => {
    const file = e.target.files?.[0]; if (!file) return
    if (!image && file.size > 45 * 1024 * 1024) { msg('الفيديو أكبر من 45 ميجا — اضغطيه الأول.'); return }
    setBusy(field); msg(image ? 'جاري رفع الصورة…' : 'جاري رفع الفيديو… استني لحد ما يخلص', true)
    try { const url = await uploadFile(api, file, image); setH((x) => ({ ...x, [field]: url })); msg('اترفع — دوسي «احفظي» تحت.', true) } catch (ex) { msg(ex.message) }
    setBusy(''); e.target.value = ''
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); save() }} className="a-form">
      <div className="a-card">
        <h3>أول حاجة في الصفحة</h3>
        <div className="field" style={{ maxWidth: 340 }}><label htmlFor="h-hero">شكل الهيدر</label>
          <select id="h-hero" value={h.hero || ''} onChange={(e) => setH({ ...h, hero: e.target.value })}><option value="">الافتراضي (الفيديو)</option>{HERO_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="field" style={{ maxWidth: 340 }}><label htmlFor="h-spot">الكشاف على فيديو الهيدر</label>
          <select id="h-spot" value={h.spot || 'cone'} onChange={(e) => setH({ ...h, spot: e.target.value })}>
            {[['cone', 'شعاع من فوق'], ['search', 'كشاف بيدوّر على المسدس'], ['mouse', 'كشاف ماشي مع الماوس'], ['stage', 'تلات كشافات مسرح'], ['scan', 'شعاع بيمسح المسدس'], ['lamp', 'لمبة ورشة متعلّقة']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select></div>
      </div>
      <div className="a-card">
        <h3>كلام الهيدر (اللي فوق الفيديو)</h3>
        <TextsEditor keys={SEC_TEXTS.intro} texts={tx} setTexts={setTx} />
        <ImgsEditor slots={SEC_IMGS.intro} imgs={h.imgs} setImgs={(v) => setH((x) => ({ ...x, imgs: v }))} upload={(f) => uploadFile(api, f, true).catch((ex) => { msg(ex.message); throw ex })} />
      </div>
      <div className="a-card">
        <h3>فيديو الهيدر</h3>
        <div className="a-fields two">
          <div className="field"><label>الفيديو (MP4، أقل من 45 ميجا){busy === 'video_url' && ' — جاري الرفع…'}</label>
            <div className="a-media">{h.video_url ? <video src={h.video_url} muted controls /> : <video src="/video/hero.mp4" muted controls poster="/video/hero-poster.jpg" />}</div>
            <div className="a-row"><label className="a-btn sm"><Icon n="upload" s={16} />غيّري الفيديو<input type="file" accept="video/mp4,video/webm" hidden onChange={up('video_url', false)} disabled={!!busy} /></label>
              {h.video_url && <button type="button" className="a-btn sm" onClick={() => setH({ ...h, video_url: '' })}>رجّعي الأصلي</button>}</div></div>
          <div className="field"><label>صورة بتظهر لحد ما الفيديو يحمّل{busy === 'poster_url' && ' — جاري الرفع…'}</label>
            <div className="a-media"><img src={h.poster_url || '/video/hero-poster.jpg'} alt="" /></div>
            <div className="a-row"><label className="a-btn sm"><Icon n="upload" s={16} />غيّري الصورة<input type="file" accept="image/*" hidden onChange={up('poster_url', true)} disabled={!!busy} /></label>
              {h.poster_url && <button type="button" className="a-btn sm" onClick={() => setH({ ...h, poster_url: '' })}>رجّعي الأصلية</button>}</div></div>
        </div>
      </div>
      <div className="a-card">
        <h3>أقسام الصفحة</h3>
        <p className="muted small">رتّبي الأقسام بالأسهم، وخبّي اللي مش عايزاه، واختاري المنتجات اللي تظهر في أي قسم بيعرض منتجات. ماتنسيش «احفظي» تحت.</p>
        <SectionsEditor h={h} setH={setH} products={data.products} texts={tx} setTexts={setTx} upload={(f) => uploadFile(api, f, true).catch((ex) => { msg(ex.message); throw ex })} />
      </div>
      <Save disabled={!!busy} />
    </form>
  )
}

/* ---------- العروض والشحن ---------- */
export function Offers({ api, msg, data }) {
  const [s, setS] = useState(null)
  useEffect(() => { api('/rest/v1/settings?select=key,value').then((rows) => { const o = structuredClone(FALLBACK_SETTINGS); rows.forEach((r) => { o[r.key] = r.value }); setS(o) }).catch((e) => msg(e.message)) }, [api, msg])
  if (!s) return <Loading />
  const o = s.offer || {}
  const setOffer = (k) => (e) => setS({ ...s, offer: { ...o, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } })
  const lines = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean)
  const save = async (e) => {
    e.preventDefault()
    const iso = (v) => (v ? new Date(v).toISOString() : null)
    const deals = { ...(s.deals || {}), items: (s.deals?.items || []).map((x) => ({ ...x, ends_at: iso(x.ends_at) })) }
    const rows = [{ key: 'announcement', value: s.announcement }, { key: 'offer', value: { ...o, ends_at: iso(o.ends_at) } }, { key: 'shipping_fee', value: +s.shipping_fee || 0 }, { key: 'deals', value: deals }, { key: 'offers_page', value: s.offers_page || {} }, { key: 'texts', value: s.texts || {} }]
    try { await api('/rest/v1/settings', { method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }); msg('اتحفظ — هيظهر في الموقع أول ما الصفحة تتحدّث.', true) } catch (ex) { msg(ex.message) }
  }
  return (
    <form onSubmit={save} className="a-form">
      <div className="a-card">
        <h3>حيطة العروض (سكشن العروض في الصفحة الرئيسية)</h3>
        <DealsEditor deals={s.deals || {}} setDeals={(d) => setS((x) => ({ ...x, deals: d }))} products={data.products} api={api} msg={msg} reloadProducts={data.reloadProducts} />
      </div>
      <div className="a-card">
        <h3>صفحة العروض (/offers)</h3>
        <p className="muted small">الصفحة بتعرض نفس منتجات «حيطة العروض» اللي فوق. <a href="/offers" target="_blank" rel="noreferrer">افتحي الصفحة</a></p>
        <div className="field" style={{ maxWidth: 380 }}><label htmlFor="op-top">العرض اللي يظهر كبير فوق</label>
          <select id="op-top" value={s.offers_page?.featured || ''} onChange={(e) => setS({ ...s, offers_page: { ...(s.offers_page || {}), featured: e.target.value } })}>
            <option value="">تلقائي (اللي توفيره أكبر)</option>
            {(s.deals?.items?.length ? s.deals.items.map((x) => x.slug) : data.products.filter((p) => p.old_price > p.price).map((p) => p.slug).concat(['complete-kit-case', 'fastening-tool-yellow', 'fastening-tool-orange'])).filter((v, i, a) => a.indexOf(v) === i).map((slug) => <option key={slug} value={slug}>{data.products.find((p) => p.slug === slug)?.name_ar || slug}</option>)}
          </select></div>
        <div className="a-checks">
          {[['hide_stats', 'أرقام العروض في الهيدر', true], ['show_grid', '«كل العروض»'], ['show_compare', '«قارن بين العروض»'], ['show_steps', '«إزاي تطلب» (الـ٣ خطوات)']].map(([k, l, inv]) => {
            const op = s.offers_page || {}
            const on = inv ? !op[k] : op[k] !== false
            return <label key={k} className="a-switch"><input type="checkbox" checked={on} onChange={(e) => setS({ ...s, offers_page: { ...op, [k]: inv ? !e.target.checked : e.target.checked } })} /><span />{l}</label>
          })}
        </div>
        <h3 style={{ marginTop: 6 }}>كلام الصفحة</h3>
        <TextsEditor keys={SEC_TEXTS.offersPage} texts={s.texts} setTexts={(v) => setS((x) => ({ ...x, texts: v }))} />
      </div>
      <div className="a-card">
        <h3>الشحن</h3>
        <div className="field" style={{ maxWidth: 260 }}><label htmlFor="o-ship">مصاريف الشحن (ج.م)</label><input id="o-ship" type="number" min="0" value={s.shipping_fee ?? 0} onChange={(e) => setS({ ...s, shipping_fee: e.target.value })} /></div>
      </div>
      <div className="a-card">
        <h3>الشريط اللي فوق الموقع</h3>
        <p className="muted small">كل سطر رسالة، وبيلفّوا ورا بعض.</p>
        <div className="a-fields two">
          <div className="field"><label htmlFor="an-ar">بالعربي</label><textarea id="an-ar" rows="4" defaultValue={(s.announcement?.ar || []).join('\n')} onChange={(e) => setS({ ...s, announcement: { ...s.announcement, ar: lines(e.target.value) } })} /></div>
          <div className="field"><label htmlFor="an-en">بالإنجليزي</label><textarea id="an-en" rows="4" dir="ltr" defaultValue={(s.announcement?.en || []).join('\n')} onChange={(e) => setS({ ...s, announcement: { ...s.announcement, en: lines(e.target.value) } })} /></div>
        </div>
      </div>
      <div className="a-card">
        <h3>بانر العرض في الصفحة الرئيسية</h3>
        <label className="a-switch"><input type="checkbox" checked={!!o.active} onChange={setOffer('active')} /><span />العرض شغال</label>
        <div className="a-fields two">
          <div className="field"><label>العنوان الصغير بالعربي</label><input value={o.title_ar || ''} onChange={setOffer('title_ar')} /></div>
          <div className="field"><label>العنوان الصغير بالإنجليزي</label><input dir="ltr" value={o.title_en || ''} onChange={setOffer('title_en')} /></div>
          <div className="field"><label>العنوان الكبير بالعربي</label><input value={o.text_ar || ''} onChange={setOffer('text_ar')} /></div>
          <div className="field"><label>العنوان الكبير بالإنجليزي</label><input dir="ltr" value={o.text_en || ''} onChange={setOffer('text_en')} /></div>
          <div className="field"><label>ينتهي في (فاضي = آخر الشهر)</label><input type="datetime-local" value={toLocalInput(o.ends_at)} onChange={setOffer('ends_at')} /></div>
          <div className="field"><label>المنتج اللي عليه العرض</label><select value={o.product_slug || ''} onChange={setOffer('product_slug')}><option value="">تلقائي (أول منتج عليه خصم)</option>{data.products.map((p) => <option key={p.slug} value={p.slug}>{p.name_ar}</option>)}</select></div>
        </div>
      </div>
      <Save />
    </form>
  )
}

/* ---------- بيانات التواصل ---------- */
export function Contact({ api, msg }) {
  const [c, setC] = useSetting(api, msg, 'contact')
  const [tx, setTx] = useSetting(api, msg, 'texts')
  if (!c || !tx) return <Loading />
  const save = () => saveMany(api, msg, [{ key: 'contact', value: c }, { key: 'texts', value: tx }])
  const F = (k, label, props = {}) => <div className="field"><label htmlFor={`c-${k}`}>{label}</label><input id={`c-${k}`} value={c[k] || ''} onChange={(e) => setC({ ...c, [k]: e.target.value })} {...props} /></div>
  return (
    <form onSubmit={(e) => { e.preventDefault(); save() }} className="a-form">
      <div className="a-card">
        <h3>التواصل</h3>
        <div className="a-fields two">
          {F('whatsapp', 'رقم الواتساب', { dir: 'ltr', placeholder: CONFIG.PHONE })}
          {F('email', 'الإيميل اللي بيظهر للعملاء', { type: 'email', dir: 'ltr' })}
          {F('address_ar', 'العنوان بالعربي')}{F('address_en', 'العنوان بالإنجليزي', { dir: 'ltr' })}
          {F('hours_ar', 'مواعيد العمل بالعربي', { placeholder: 'من السبت للخميس 10 ص — 8 م' })}{F('hours_en', 'مواعيد العمل بالإنجليزي', { dir: 'ltr' })}
          {F('maps', 'لينك Google Maps', { dir: 'ltr', type: 'url' })}
        </div>
      </div>
      <MailTest msg={msg} />
      <div className="a-card">
        <h3>كلام صفحة «تواصل معنا»</h3>
        <TextsEditor keys={CONTACT_KEYS} texts={tx} setTexts={setTx} />
      </div>
      <div className="a-card">
        <h3>السوشيال ميديا</h3>
        <p className="muted small">اللي يفضل فاضي مش بيظهر في الموقع.</p>
        <div className="a-fields two">{['facebook', 'instagram', 'tiktok', 'youtube'].map((k) => F(k, k[0].toUpperCase() + k.slice(1), { dir: 'ltr', type: 'url', placeholder: 'https://' }))}</div>
      </div>
      <Save />
    </form>
  )
}
