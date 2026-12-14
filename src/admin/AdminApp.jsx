// لوحة التحكم — Supabase Auth + REST + Storage (من غير مكتبة)
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CONFIG } from '../lib/config'
import { FALLBACK_SETTINGS } from '../data/defaults'
import { DICT } from '../lib/dict'
import { HOME_SECTIONS, HERO_OPTIONS } from '../data/hero'
import './admin.css'

const KEY = 'mt-admin-session'
const loadSession = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null } }

/* ---------- API ---------- */
function useApi() {
  const [session, setSession] = useState(loadSession)
  const save = (s) => { setSession(s); try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY) } catch {} }
  const auth = async (grant, body) => {
    const r = await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const d = await r.json()
    if (!r.ok) throw new Error(d.error_description || d.msg || 'بيانات الدخول غلط.')
    const s = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + d.expires_in * 1000, email: d.user?.email }
    save(s); return s
  }
  const api = useCallback(async (path, { method = 'GET', body, headers = {}, raw } = {}) => {
    let s = session
    if (s && Date.now() > s.expires_at - 60000) { try { s = await auth('refresh_token', { refresh_token: s.refresh_token }) } catch { save(null); throw new Error('انتهت الجلسة — سجّلي دخول تاني.') } }
    const h = { apikey: CONFIG.SUPABASE_KEY, ...headers }
    if (s) h.Authorization = `Bearer ${s.access_token}`
    if (!raw) h['Content-Type'] = 'application/json'
    const r = await fetch(CONFIG.SUPABASE_URL + path, { method, headers: h, body: raw ? body : body ? JSON.stringify(body) : undefined })
    const txt = await r.text(); const data = txt ? JSON.parse(txt) : null
    if (r.status === 401) { save(null); throw new Error('انتهت الجلسة — سجّلي دخول تاني.') }
    if (!r.ok) throw new Error(data?.message || data?.msg || `HTTP ${r.status}`)
    return data
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])
  return { session, api, login: (email, password) => auth('password', { email, password }), logout: () => save(null) }
}

// ضغط الصورة لـ WebP (أقصى عرض 1600) قبل الرفع
async function compress(file) {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob(res, 'image/webp', 0.82))
}

const card = { background: 'var(--plate)', border: '1px solid var(--line)', padding: '1.4rem' }
const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }
const table = { width: '100%', borderCollapse: 'collapse', fontSize: '.92rem' }
const cell = { padding: '.7rem .5rem', borderBottom: '1px solid var(--line)', textAlign: 'start', verticalAlign: 'top' }
const H2 = ({ children }) => <h2 style={{ fontSize: '1.15rem' }}>{children}</h2>

function Login({ onLogin }) {
  const [err, setErr] = useState('')
  const submit = async (e) => { e.preventDefault(); setErr(''); try { await onLogin(e.target.email.value.trim(), e.target.pw.value) } catch (ex) { setErr(ex.message) } }
  return (
    <form onSubmit={submit} style={{ ...card, maxWidth: 400, margin: '10vh auto', display: 'grid', gap: '1rem' }}>
      <img src="/img/logo-160.webp" alt="MASTER TOOLS" style={{ height: 70, width: 'auto', margin: 'auto' }} />
      <h1 style={{ fontSize: '1.3rem', textAlign: 'center' }}>دخول لوحة التحكم</h1>
      {!CONFIG.SUPABASE_URL && <p className="err">Supabase لسه مش متوصل: اكتبي VITE_SUPABASE_URL و VITE_SUPABASE_KEY في ملف .env</p>}
      <div className="field"><label htmlFor="em">الإيميل</label><input id="em" name="email" type="email" required autoComplete="username" /></div>
      <div className="field"><label htmlFor="pw">كلمة السر</label><input id="pw" name="pw" type="password" required autoComplete="current-password" /></div>
      {err && <p className="err">{err}</p>}
      <button className="btn btn-volt">دخول</button>
    </form>
  )
}

const ST = { new: 'جديد', confirmed: 'متأكد', shipped: 'اتشحن', delivered: 'اتسلّم', cancelled: 'ملغي' }
function Orders({ api, msg }) {
  const [rows, setRows] = useState(null)
  const [backup, setBackup] = useState([])
  useEffect(() => {
    api('/rest/v1/orders?select=*&order=created_at.desc&limit=200').then(setRows).catch((e) => msg(e.message))
    // طلبات اتسجلت احتياطي في الرسائل (لو تسجيل الطلب نفسه فشل) — بتظهر هنا كمان عشان ما تفوتش
    api(`/rest/v1/messages?select=*&message=like.${encodeURIComponent('🛒*')}&is_read=eq.false&order=created_at.desc`).then(setBackup).catch(() => {})
  }, [api, msg])
  const doneBackup = async (m) => { try { await api(`/rest/v1/messages?id=eq.${m.id}`, { method: 'PATCH', body: { is_read: true }, headers: { Prefer: 'return=minimal' } }); setBackup((b) => b.filter((x) => x.id !== m.id)) } catch (e) { msg(e.message) } }
  const status = async (o, v) => {
    try { await api(`/rest/v1/orders?id=eq.${o.id}`, { method: 'PATCH', body: { status: v }, headers: { Prefer: 'return=minimal' } }); setRows((r) => r.map((x) => (x.id === o.id ? { ...x, status: v } : x))); msg('اتحفظت الحالة.', true) } catch (e) { msg(e.message) }
  }
  if (!rows) return <p className="muted">جاري التحميل…</p>
  return (
    <>
    {backup.length > 0 && (
      <div style={{ ...card, marginBottom: '1rem', borderInlineStart: '4px solid #f59e0b', display: 'grid', gap: '.8rem' }}>
        <H2>طلبات اتسجلت احتياطي ({backup.length}) — وصلت بس محتاجة تتنقل للطلبات بإيدك</H2>
        {backup.map((m) => (
          <div key={m.id} style={{ borderTop: '1px solid var(--line)', paddingTop: '.8rem' }}>
            <b>{m.name} — <a href={`tel:${m.phone}`}>{m.phone}</a></b> <span className="muted">{new Date(m.created_at).toLocaleString('ar-EG')}</span>
            <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: '.5rem 0' }}>{m.message}</pre>
            <button className="btn btn-ghost" onClick={() => doneBackup(m)}>اتعامل معاه</button>
          </div>))}
      </div>
    )}
    <div style={{ ...card, overflowX: 'auto' }}><table style={table}>
      <thead><tr>{['#', 'التاريخ', 'العميل', 'العنوان', 'المنتجات', 'الإجمالي', 'الحالة'].map((h) => <th key={h} style={{ ...cell, color: 'var(--ink-3)' }}>{h}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map((o) => (
        <tr key={o.id}>
          <td style={cell}>{o.order_number}{o.needs_review && <><br /><span title="فيه منتج مش لاقيه أو المخزون خلص — راجعي السعر والكمية" style={{ display: 'inline-block', marginTop: 4, padding: '2px 8px', borderRadius: 999, background: '#fef3c7', color: '#92400e', fontSize: 12 }}>راجعيه</span></>}</td>
          <td style={cell}>{new Date(o.created_at).toLocaleString('ar-EG')}</td>
          <td style={cell}>{o.name}<br /><a href={`tel:${o.phone}`}>{o.phone}</a> · <a href={`https://wa.me/2${o.phone}`} target="_blank" rel="noreferrer">واتساب</a></td>
          <td style={cell}>{o.governorate} — {o.city}<br /><span className="muted">{o.address}</span>{o.notes && <><br /><span className="muted">ملاحظة: {o.notes}</span></>}</td>
          <td style={cell}>{o.items.map((i, k) => <div key={k}>{i.name_ar} × {i.qty}{i.unverified && <small style={{ color: '#92400e' }}> (مش في المنتجات)</small>}{i.low_stock && <small style={{ color: '#92400e' }}> (المخزون كان خلصان)</small>}</div>)}</td>
          <td style={cell}>{Number(o.total).toLocaleString('ar-EG')} ج.م</td>
          <td style={cell}><select value={o.status} onChange={(e) => status(o, e.target.value)} style={{ minHeight: 36, border: '1px solid var(--line-2)' }}>{Object.entries(ST).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
        </tr>)) : <tr><td colSpan="7" style={cell} className="muted">مفيش طلبات لسه.</td></tr>}</tbody>
    </table></div>
    </>
  )
}

const EMPTY = { slug: '', name_ar: '', name_en: '', desc_ar: '', desc_en: '', category: 'fastening', price: 0, old_price: '', stock: 0, badge: '', images: [], specs: [], featured: false, active: true, sort: 0 }
function ProductForm({ api, msg, p, onDone }) {
  const [d, setD] = useState(() => ({ ...EMPTY, ...p, old_price: p?.old_price ?? '' }))
  const set = (k) => (e) => setD({ ...d, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const upload = async (e) => {
    for (const file of e.target.files) {
      msg('جاري ضغط ورفع الصورة…', true)
      try {
        const blob = await compress(file); const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`
        await api(`/storage/v1/object/products/${name}`, { method: 'POST', body: blob, raw: true, headers: { 'Content-Type': 'image/webp', 'cache-control': '31536000' } })
        const url = `${CONFIG.SUPABASE_URL}/storage/v1/object/public/products/${name}`
        setD((x) => ({ ...x, images: [...x.images, url] })); msg('اترفعت.', true)
      } catch (ex) { msg(ex.message) }
    }
    e.target.value = ''
  }
  const save = async (e) => {
    e.preventDefault()
    const body = { ...d, price: +d.price, old_price: d.old_price === '' ? null : +d.old_price, stock: +d.stock || 0, sort: +d.sort || 0, specs: d.specs.filter((s) => s.k_ar || s.k_en) }
    delete body.id; delete body.created_at
    try {
      if (p?.id) await api(`/rest/v1/products?id=eq.${p.id}`, { method: 'PATCH', body, headers: { Prefer: 'return=minimal' } })
      else await api('/rest/v1/products', { method: 'POST', body, headers: { Prefer: 'return=minimal' } })
      msg('اتحفظ المنتج.', true); onDone()
    } catch (ex) { msg(ex.message) }
  }
  const del = async () => { if (!confirm('متأكدة إنك عايزة تحذفي المنتج؟')) return; try { await api(`/rest/v1/products?id=eq.${p.id}`, { method: 'DELETE' }); onDone() } catch (ex) { msg(ex.message) } }
  const F = (k, label, props = {}) => <div className="field"><label htmlFor={`p-${k}`}>{label}</label><input id={`p-${k}`} value={d[k] ?? ''} onChange={set(k)} {...props} /></div>
  const setSpec = (i, k, v) => setD({ ...d, specs: d.specs.map((s, n) => (n === i ? { ...s, [k]: v } : s)) })
  return (
    <form onSubmit={save} style={{ ...card, display: 'grid', gap: '1rem' }}>
      <H2>{p ? 'تعديل منتج' : 'منتج جديد'}</H2>
      <div style={grid}>
        {F('name_ar', 'الاسم بالعربي *', { required: true })}{F('name_en', 'الاسم بالإنجليزي')}
        {F('slug', 'الرابط (حروف إنجليزي وشرطات) *', { required: true, pattern: '[a-z0-9-]+' })}
        <div className="field"><label htmlFor="p-cat">القسم</label><select id="p-cat" value={d.category} onChange={set('category')}><option value="fastening">أدوات تثبيت</option><option value="kits">أطقم</option><option value="safety">أدوات حماية</option><option value="accessories">إكسسوارات وقطع غيار</option></select></div>
        {F('price', 'السعر *', { type: 'number', required: true, min: 0, step: '0.01' })}{F('old_price', 'السعر قبل الخصم (اختياري)', { type: 'number', min: 0, step: '0.01' })}
        {F('stock', 'المخزون', { type: 'number', min: 0 })}{F('sort', 'الترتيب', { type: 'number' })}
        <div className="field"><label htmlFor="p-badge">شارة</label><select id="p-badge" value={d.badge || ''} onChange={set('badge')}><option value="">بدون</option><option value="new">جديد</option><option value="sale">خصم</option></select></div>
        <div className="field"><label><input type="checkbox" checked={!!d.featured} onChange={set('featured')} /> يظهر في الرئيسية</label><label><input type="checkbox" checked={!!d.active} onChange={set('active')} /> ظاهر في الموقع</label></div>
      </div>
      <div className="field"><label htmlFor="p-da">الوصف بالعربي</label><textarea id="p-da" value={d.desc_ar} onChange={set('desc_ar')} /></div>
      <div className="field"><label htmlFor="p-de">الوصف بالإنجليزي</label><textarea id="p-de" value={d.desc_en} onChange={set('desc_en')} /></div>
      <div className="field"><label>الصور — أول صورة بتظهر على الكارت، والتانية لما الكارت يتقلب (بتتضغط تلقائي قبل الرفع)</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem' }}>{d.images.map((s, i) => (
          <figure key={s} style={{ margin: 0, position: 'relative', width: 96, height: 96, border: '1px solid var(--line)', background: '#fff' }}>
            <img src={s} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            <button type="button" onClick={() => setD({ ...d, images: d.images.filter((_, n) => n !== i) })} aria-label="حذف" style={{ position: 'absolute', top: 2, insetInlineEnd: 2, width: 24, height: 24, borderRadius: '50%', border: 0, background: '#a3222a', color: '#fff', cursor: 'pointer' }}>×</button>
          </figure>))}</div>
        <input type="file" accept="image/*" multiple onChange={upload} />
      </div>
      <div className="field"><label>المواصفات (الخاصية ع/En — القيمة ع/En)</label>
        {d.specs.map((s, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr) auto', gap: '.4rem' }}>
            {['k_ar', 'k_en', 'v_ar', 'v_en'].map((k) => <input key={k} value={s[k] || ''} onChange={(e) => setSpec(i, k, e.target.value)} placeholder={{ k_ar: 'الخاصية', k_en: 'Property', v_ar: 'القيمة', v_en: 'Value' }[k]} style={{ minHeight: 40, border: '1px solid var(--line-2)', padding: '0 .6rem' }} />)}
            <button type="button" className="btn btn-ghost" onClick={() => setD({ ...d, specs: d.specs.filter((_, n) => n !== i) })}>حذف</button>
          </div>))}
        <button type="button" className="btn btn-ghost" style={{ width: 'max-content' }} onClick={() => setD({ ...d, specs: [...d.specs, {}] })}>إضافة خاصية</button>
      </div>
      <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
        <button className="btn btn-volt">حفظ</button>
        <button type="button" className="btn btn-ghost" onClick={onDone}>رجوع</button>
        {p?.id && <button type="button" className="btn btn-ghost" style={{ color: '#a3222a' }} onClick={del}>حذف المنتج</button>}
      </div>
    </form>
  )
}

function Products({ api, msg }) {
  const [rows, setRows] = useState(null)
  const [edit, setEdit] = useState(undefined)
  const load = useCallback(() => api('/rest/v1/products?select=*&order=sort.asc').then(setRows).catch((e) => msg(e.message)), [api, msg])
  useEffect(() => { load() }, [load])
  if (edit !== undefined) return <ProductForm api={api} msg={msg} p={edit} onDone={() => { setEdit(undefined); load() }} />
  if (!rows) return <p className="muted">جاري التحميل…</p>
  return (
    <>
      <p style={{ marginBottom: '1rem' }}><button className="btn btn-volt" onClick={() => setEdit(null)}>منتج جديد</button></p>
      <div style={{ ...card, overflowX: 'auto' }}><table style={table}>
        <thead><tr>{['', 'المنتج', 'السعر', 'المخزون', 'ظاهر', ''].map((h, i) => <th key={i} style={{ ...cell, color: 'var(--ink-3)' }}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p.id}>
            <td style={cell}><img src={p.images?.[0]} alt="" style={{ width: 64, height: 48, objectFit: 'contain' }} /></td>
            <td style={cell}>{p.name_ar}<br /><span className="muted">{p.slug}</span></td>
            <td style={cell}>{p.price}{p.old_price ? <> <s className="muted">{p.old_price}</s></> : null}</td>
            <td style={cell}>{p.stock}</td><td style={cell}>{p.active ? 'أيوه' : 'لأ'}</td>
            <td style={cell}><button className="btn btn-ghost" onClick={() => setEdit(p)}>تعديل</button></td>
          </tr>))}</tbody>
      </table></div>
    </>
  )
}

function Settings({ api, msg }) {
  const [s, setS] = useState(null)
  useEffect(() => { api('/rest/v1/settings?select=key,value').then((rows) => { const o = structuredClone(FALLBACK_SETTINGS); rows.forEach((r) => { o[r.key] = r.value }); setS(o) }).catch((e) => msg(e.message)) }, [api, msg])
  if (!s) return <p className="muted">جاري التحميل…</p>
  const o = s.offer || {}
  const setOffer = (k) => (e) => setS({ ...s, offer: { ...o, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value } })
  const lines = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean)
  const save = async (e) => {
    e.preventDefault()
    const rows = [
      { key: 'announcement', value: s.announcement },
      { key: 'offer', value: { ...o, ends_at: o.ends_at ? new Date(o.ends_at).toISOString() : null } },
      { key: 'shipping_fee', value: +s.shipping_fee || 0 },
    ]
    try { await api('/rest/v1/settings', { method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }); msg('اتحفظت الإعدادات.', true) } catch (ex) { msg(ex.message) }
  }
  return (
    <form onSubmit={save} style={{ ...card, display: 'grid', gap: '1.2rem' }}>
      <H2>شريط العروض اللي فوق (كل سطر رسالة)</H2>
      <div style={grid}>
        <div className="field"><label htmlFor="an-ar">بالعربي</label><textarea id="an-ar" rows="4" defaultValue={(s.announcement?.ar || []).join('\n')} onChange={(e) => setS({ ...s, announcement: { ...s.announcement, ar: lines(e.target.value) } })} /></div>
        <div className="field"><label htmlFor="an-en">بالإنجليزي</label><textarea id="an-en" rows="4" defaultValue={(s.announcement?.en || []).join('\n')} onChange={(e) => setS({ ...s, announcement: { ...s.announcement, en: lines(e.target.value) } })} /></div>
      </div>
      <H2>بانر العرض في الرئيسية</H2>
      <label><input type="checkbox" checked={!!o.active} onChange={setOffer('active')} /> العرض شغال</label>
      <div style={grid}>
        <div className="field"><label>العنوان الصغير بالعربي</label><input value={o.title_ar || ''} onChange={setOffer('title_ar')} /></div>
        <div className="field"><label>العنوان الصغير بالإنجليزي</label><input value={o.title_en || ''} onChange={setOffer('title_en')} /></div>
        <div className="field"><label>العنوان الكبير بالعربي</label><input value={o.text_ar || ''} onChange={setOffer('text_ar')} /></div>
        <div className="field"><label>العنوان الكبير بالإنجليزي</label><input value={o.text_en || ''} onChange={setOffer('text_en')} /></div>
        <div className="field"><label>ينتهي في (فاضي = آخر الشهر)</label><input type="datetime-local" value={o.ends_at ? String(o.ends_at).slice(0, 16) : ''} onChange={setOffer('ends_at')} /></div>
        <div className="field"><label>رابط المنتج اللي عليه العرض (slug)</label><input value={o.product_slug || ''} onChange={setOffer('product_slug')} /></div>
      </div>
      <H2>الشحن</H2>
      <div className="field" style={{ maxWidth: 260 }}><label>مصاريف الشحن (ج.م)</label><input type="number" min="0" value={s.shipping_fee ?? 0} onChange={(e) => setS({ ...s, shipping_fee: e.target.value })} /></div>
      <button className="btn btn-volt" style={{ width: 'max-content' }}>حفظ الإعدادات</button>
    </form>
  )
}

function Restock({ api, msg }) {
  const [rows, setRows] = useState(null)
  const [names, setNames] = useState({})
  useEffect(() => {
    Promise.all([api('/rest/v1/restock_requests?select=*&order=created_at.desc'), api('/rest/v1/products?select=id,name_ar')])
      .then(([r, p]) => { setRows(r); setNames(Object.fromEntries(p.map((x) => [x.id, x.name_ar]))) }).catch((e) => msg(e.message))
  }, [api, msg])
  if (!rows) return <p className="muted">جاري التحميل…</p>
  return (
    <div style={card}><table style={table}>
      <thead><tr>{['المنتج', 'الموبايل', 'التاريخ'].map((h) => <th key={h} style={{ ...cell, color: 'var(--ink-3)' }}>{h}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map((r) => <tr key={r.id}><td style={cell}>{names[r.product_id] || r.product_id}</td><td style={cell}><a href={`https://wa.me/2${r.phone}`} target="_blank" rel="noreferrer">{r.phone}</a></td><td style={cell}>{new Date(r.created_at).toLocaleString('ar-EG')}</td></tr>) : <tr><td colSpan="3" style={cell} className="muted">مفيش طلبات.</td></tr>}</tbody>
    </table></div>
  )
}

function Messages({ api, msg }) {
  const [rows, setRows] = useState(null)
  useEffect(() => { api('/rest/v1/messages?select=*&order=created_at.desc&limit=200').then(setRows).catch((e) => msg(e.message)) }, [api, msg])
  const read = async (m) => { try { await api(`/rest/v1/messages?id=eq.${m.id}`, { method: 'PATCH', body: { is_read: !m.is_read }, headers: { Prefer: 'return=minimal' } }); setRows((r) => r.map((x) => (x.id === m.id ? { ...x, is_read: !x.is_read } : x))) } catch (e) { msg(e.message) } }
  if (!rows) return <p className="muted">جاري التحميل…</p>
  return (
    <div style={{ display: 'grid', gap: '.8rem' }}>
      {rows.length ? rows.map((m) => (
        <div key={m.id} style={{ ...card, borderInlineStart: m.is_read ? '1px solid var(--line)' : '3px solid var(--gold)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <b>{m.name} — <a href={`https://wa.me/2${m.phone}`} target="_blank" rel="noreferrer">{m.phone}</a></b>
            <span className="muted">{new Date(m.created_at).toLocaleString('ar-EG')}</span>
          </div>
          <p style={{ margin: '.6rem 0', whiteSpace: 'pre-wrap' }}>{m.message}</p>
          <button className="btn btn-ghost" onClick={() => read(m)}>{m.is_read ? 'علّميها مش مقروءة' : 'علّميها مقروءة'}</button>
        </div>)) : <p className="muted">مفيش رسايل لسه.</p>}
    </div>
  )
}


/* ---------- الإعدادات: تحميل وحفظ مفتاح واحد ---------- */
function useSetting(api, msg, key) {
  const [v, setV] = useState(null)
  useEffect(() => {
    api(`/rest/v1/settings?select=value&key=eq.${key}`).then((r) => setV(structuredClone(r?.[0]?.value ?? FALLBACK_SETTINGS[key]))).catch((e) => msg(e.message))
  }, [api, msg, key])
  const save = async (value) => {
    try { await api('/rest/v1/settings', { method: 'POST', body: [{ key, value }], headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }); msg('اتحفظ — هيظهر في الموقع أول ما الصفحة تتحدّث.', true) } catch (ex) { msg(ex.message) }
  }
  return [v, setV, save]
}

// رفع ملف (صورة أو فيديو) على Supabase Storage ويرجّع الرابط
async function uploadFile(api, file, { image = false } = {}) {
  const blob = image ? await compress(file) : file
  const ext = image ? 'webp' : (file.name.split('.').pop() || 'bin').toLowerCase()
  const name = `site/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  await api(`/storage/v1/object/products/${name}`, { method: 'POST', body: blob, raw: true, headers: { 'Content-Type': image ? 'image/webp' : file.type || 'application/octet-stream', 'cache-control': '31536000' } })
  return `${CONFIG.SUPABASE_URL}/storage/v1/object/public/products/${name}`
}

/* ---------- النصوص: أي كلام في الموقع ---------- */
const GROUPS = { home: 'الصفحة الرئيسية', sec: 'أقسام الرئيسية', fasten: 'ثبّتها في ثانية', unpack: 'افتح الشنطة', dark: 'الكشاف', builder: 'اعمل طقمك', product: 'صفحة المنتج', card: 'كارت المنتج', checkout: 'إتمام الطلب', shop: 'كل المنتجات', contact: 'تواصل معانا', ct: 'تواصل معانا', footer: 'الفوتر', ftr: 'الفوتر', tabs: 'منتجاتنا', why: 'ليه ماستر تولز؟', co: 'إتمام الطلب', ok: 'بعد الطلب', sv: 'المميزات', nav: 'القايمة', cat: 'الأقسام', sort: 'الترتيب', story: 'كل تفصيلة محسوبة', hf: 'فورم المساعدة' }
const groupOf = (k) => (k.includes('.') ? k.split('.')[0] : 'عام')
function Texts({ api, msg }) {
  const [tx, setTx, save] = useSetting(api, msg, 'texts')
  const [q, setQ] = useState('')
  const [g, setG] = useState('')
  if (!tx) return <p className="muted">جاري التحميل…</p>
  const keys = Object.keys(DICT.ar).filter((k) => typeof DICT.ar[k] === 'string')
  const groups = [...new Set(keys.map(groupOf))]
  const shown = keys.filter((k) => (!g || groupOf(k) === g) && (!q || `${DICT.ar[k]} ${DICT.en[k] || ''} ${tx.ar?.[k] || ''}`.toLowerCase().includes(q.toLowerCase())))
  const set = (lang, k, v) => setTx((x) => { const n = { ar: { ...(x?.ar || {}) }, en: { ...(x?.en || {}) } }; if (v.trim() && v !== DICT[lang][k]) n[lang][k] = v; else delete n[lang][k]; return n })
  const changed = Object.keys(tx.ar || {}).length + Object.keys(tx.en || {}).length
  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div style={{ ...card, display: 'flex', gap: '.6rem', flexWrap: 'wrap', alignItems: 'end', position: 'sticky', top: 0, zIndex: 2 }}>
        <div className="field" style={{ flex: '1 1 240px' }}><label htmlFor="tq">دوّري على كلمة في الموقع</label><input id="tq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثلًا: الدفع عند الاستلام" /></div>
        <div className="field"><label htmlFor="tg">الجزء</label><select id="tg" value={g} onChange={(e) => setG(e.target.value)}><option value="">الكل</option>{groups.map((x) => <option key={x} value={x}>{GROUPS[x] || x}</option>)}</select></div>
        <button className="btn btn-volt" onClick={() => save(tx)}>حفظ النصوص ({changed} متغيّر)</button>
      </div>
      <p className="muted">اكتبي النص الجديد في الخانة. الخانة الفاضية = النص الأصلي (المكتوب بالرمادي). {shown.length} نص.</p>
      {shown.slice(0, 150).map((k) => (
        <div key={k} style={{ ...card, display: 'grid', gap: '.5rem', padding: '1rem' }}>
          <small className="muted">{GROUPS[groupOf(k)] || groupOf(k)} · <span dir="ltr">{k}</span></small>
          <div style={grid}>
            {['ar', 'en'].map((l) => {
              const long = (DICT[l][k] || '').length > 60
              const P = { id: `t-${l}-${k}`, dir: l === 'ar' ? 'rtl' : 'ltr', placeholder: DICT[l][k] || '', value: tx[l]?.[k] || '', onChange: (e) => set(l, k, e.target.value), style: { width: '100%', minHeight: 40, border: '1px solid var(--line-2)', padding: '.5rem .7rem', background: tx[l]?.[k] ? 'rgba(244,44,55,.06)' : undefined } }
              return <div className="field" key={l}><label htmlFor={P.id}>{l === 'ar' ? 'بالعربي' : 'بالإنجليزي'}</label>{long ? <textarea rows="3" {...P} /> : <input {...P} />}</div>
            })}
          </div>
        </div>
      ))}
      {shown.length > 150 && <p className="muted">فيه {shown.length - 150} نص كمان — استخدمي البحث أو اختاري جزء.</p>}
    </div>
  )
}

/* ---------- بيانات التواصل ---------- */
function Contact({ api, msg }) {
  const [c, setC, save] = useSetting(api, msg, 'contact')
  if (!c) return <p className="muted">جاري التحميل…</p>
  const F = (k, label, props = {}) => <div className="field"><label htmlFor={`c-${k}`}>{label}</label><input id={`c-${k}`} value={c[k] || ''} onChange={(e) => setC({ ...c, [k]: e.target.value })} {...props} /></div>
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(c) }} style={{ ...card, display: 'grid', gap: '1.2rem' }}>
      <H2>التواصل</H2>
      <div style={grid}>
        {F('whatsapp', 'رقم الواتساب (فاضي = الرقم اللي في الكود)', { dir: 'ltr', placeholder: CONFIG.PHONE })}
        {F('email', 'إيميل بيظهر للعملاء', { type: 'email', dir: 'ltr' })}
        {F('address_ar', 'العنوان بالعربي')}{F('address_en', 'العنوان بالإنجليزي', { dir: 'ltr' })}
        {F('hours_ar', 'مواعيد العمل بالعربي', { placeholder: 'من السبت للخميس 10 ص — 8 م' })}{F('hours_en', 'مواعيد العمل بالإنجليزي', { dir: 'ltr' })}
        {F('maps', 'لينك Google Maps', { dir: 'ltr', type: 'url' })}
      </div>
      <H2>السوشيال ميديا (اللي فاضي مش بيظهر)</H2>
      <div style={grid}>{['facebook', 'instagram', 'tiktok', 'youtube'].map((k) => F(k, k[0].toUpperCase() + k.slice(1), { dir: 'ltr', type: 'url', placeholder: 'https://' }))}</div>
      <button className="btn btn-volt" style={{ width: 'max-content' }}>حفظ بيانات التواصل</button>
    </form>
  )
}

/* ---------- الصفحة الرئيسية: الهيدر والفيديو والأقسام ---------- */
function HomePage({ api, msg }) {
  const [h, setH, save] = useSetting(api, msg, 'home')
  const [busy, setBusy] = useState('')
  if (!h) return <p className="muted">جاري التحميل…</p>
  const hidden = h.hidden || []
  const up = (field, image) => async (e) => {
    const file = e.target.files?.[0]; if (!file) return
    if (!image && file.size > 45 * 1024 * 1024) { msg('الفيديو أكبر من 45 ميجا — اضغطيه الأول.'); return }
    setBusy(field); msg(image ? 'جاري ضغط ورفع الصورة…' : 'جاري رفع الفيديو… استني لحد ما يخلص', true)
    try { const url = await uploadFile(api, file, { image }); setH((x) => ({ ...x, [field]: url })); msg('اترفع — دوسي «حفظ» تحت.', true) } catch (ex) { msg(ex.message) }
    setBusy(''); e.target.value = ''
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(h) }} style={{ ...card, display: 'grid', gap: '1.2rem' }}>
      <H2>شكل الهيدر (أول حاجة في الصفحة)</H2>
      <div className="field" style={{ maxWidth: 320 }}><label htmlFor="h-hero">الهيدر</label>
        <select id="h-hero" value={h.hero || ''} onChange={(e) => setH({ ...h, hero: e.target.value })}><option value="">الافتراضي</option>{HERO_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <H2>فيديو الهيدر</H2>
      <div style={grid}>
        <div className="field"><label>الفيديو (MP4 — أقل من 45 ميجا){busy === 'video_url' && ' — جاري الرفع…'}</label>
          {h.video_url && <video src={h.video_url} muted controls style={{ width: '100%', maxHeight: 180, background: '#000' }} />}
          <input type="file" accept="video/mp4,video/webm" onChange={up('video_url', false)} disabled={!!busy} />
          {h.video_url && <button type="button" className="btn btn-ghost" onClick={() => setH({ ...h, video_url: '' })}>رجّعي الفيديو الأصلي</button>}</div>
        <div className="field"><label>صورة بتظهر لحد ما الفيديو يحمّل{busy === 'poster_url' && ' — جاري الرفع…'}</label>
          {h.poster_url && <img src={h.poster_url} alt="" style={{ width: '100%', maxHeight: 180, objectFit: 'cover' }} />}
          <input type="file" accept="image/*" onChange={up('poster_url', true)} disabled={!!busy} />
          {h.poster_url && <button type="button" className="btn btn-ghost" onClick={() => setH({ ...h, poster_url: '' })}>رجّعي الصورة الأصلية</button>}</div>
      </div>
      <H2>الأقسام اللي بتظهر</H2>
      <div style={{ ...grid, gap: '.4rem' }}>{HOME_SECTIONS.map(([k, l]) => (
        <label key={k} style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
          <input type="checkbox" checked={!hidden.includes(k)} onChange={(e) => setH({ ...h, hidden: e.target.checked ? hidden.filter((x) => x !== k) : [...hidden, k] })} /> {l}
        </label>))}</div>
      <button className="btn btn-volt" style={{ width: 'max-content' }} disabled={!!busy}>حفظ الصفحة الرئيسية</button>
    </form>
  )
}

const TABS = [['orders', 'الطلبات', Orders], ['messages', 'الرسائل', Messages], ['products', 'المنتجات', Products], ['home', 'الصفحة الرئيسية', HomePage], ['texts', 'النصوص', Texts], ['contact', 'بيانات التواصل', Contact], ['settings', 'العروض والشحن', Settings], ['restock', 'طلبات التوفير', Restock]]
export default function AdminApp() {
  const { session, api, login, logout } = useApi()
  const [tab, setTab] = useState('orders')
  const [admin, setAdmin] = useState(null)
  const [note, setNote] = useState(['', false])
  const msg = useCallback((t, ok) => setNote([t, ok]), [])
  useEffect(() => { document.title = 'لوحة التحكم | MASTER TOOLS'; document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar' }, [])
  useEffect(() => {
    if (!session) { setAdmin(null); return }
    api('/rest/v1/rpc/is_admin', { method: 'POST', body: {} }).then((ok) => { if (!ok) { msg(`الحساب ${session.email} مش أدمن. ضيفيه في جدول admins من Supabase.`); logout() } setAdmin(!!ok) }).catch((e) => msg(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token])
  if (!session) return <div className="adm" style={{ padding: '0 1rem' }}>{note[0] && <p className="err" style={{ textAlign: 'center', marginTop: '2rem' }}>{note[0]}</p>}<Login onLogin={login} /></div>
  const View = TABS.find((x) => x[0] === tab)[2]
  return (
    <div className="adm"><div style={{ width: 'min(1200px, 100% - 2rem)', margin: '0 auto', padding: '1.5rem 0 4rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <img src="/img/logo-160.webp" alt="" style={{ height: 48, width: 'auto' }} />
        <h1 style={{ fontSize: '1.3rem', marginInlineEnd: 'auto' }}>لوحة التحكم</h1>
        <span className="muted">{session.email}</span>
        <Link className="btn btn-ghost" to="/" target="_blank">الموقع</Link>
        <button className="btn btn-ghost" onClick={logout}>خروج</button>
      </div>
      <div style={{ display: 'flex', gap: '.4rem', marginBottom: '1.2rem', flexWrap: 'wrap' }}>
        {TABS.map(([k, l]) => <button key={k} className="chip" aria-pressed={tab === k} onClick={() => { setTab(k); msg('') }}>{l}</button>)}
      </div>
      <p role="status" style={{ minHeight: '1.4em', color: note[1] ? '#23774a' : '#a3222a' }}>{note[0]}</p>
      {admin ? <View api={api} msg={msg} /> : <p className="muted">جاري التحقق…</p>}
    </div></div>
  )
}
