// لوحة التحكم — Supabase Auth + REST + Storage (من غير مكتبة)
import { useCallback, useEffect, useState } from 'react'
import { CONFIG } from '../lib/config'
import { useTheme } from '../lib/theme'
import { Icon } from './ui'
import Orders from './Orders'
import Messages from './Messages'
import Products from './Products'
import { Overview, HomePage, Offers, Contact, Restock, SiteTexts } from './Pages'
import Seo from './Seo'
import Team from './Team'
import { isOrderMsg, importOrderMessages } from './importOrders'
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

function Login({ onLogin }) {
  const [err, setErr] = useState('')
  const submit = async (e) => { e.preventDefault(); setErr(''); try { await onLogin(e.target.email.value.trim(), e.target.pw.value) } catch (ex) { setErr(ex.message) } }
  return (
    <form onSubmit={submit} className="a-card a-login">
      <img src="/img/logo-160.webp" alt="MASTER TOOLS" style={{ height: 70, width: 'auto', margin: 'auto' }} />
      <h1 style={{ fontSize: '1.3rem', textAlign: 'center' }}>دخول لوحة التحكم</h1>
      {!CONFIG.SUPABASE_URL && <p className="err">Supabase لسه مش متوصل: اكتبي VITE_SUPABASE_URL و VITE_SUPABASE_KEY في ملف .env</p>}
      <div className="field"><label htmlFor="em">الإيميل</label><input id="em" name="email" type="email" required autoComplete="username" /></div>
      <div className="field"><label htmlFor="pw">كلمة السر</label><input id="pw" name="pw" type="password" required autoComplete="current-password" /></div>
      {err && <p className="err">{err}</p>}
      <button className="a-btn primary">دخول</button>
    </form>
  )
}


/* ---------- البيانات المشتركة (الأرقام اللي في القايمة والنظرة العامة) ---------- */
function useData(api, msg, ready) {
  const [orders, setOrders] = useState(null)
  const [messages, setMessages] = useState(null)
  const [products, setProducts] = useState(null)
  const [restock, setRestock] = useState([])
  const reloadProducts = useCallback(() => api('/rest/v1/products?select=*&order=sort.asc,created_at.asc').then(setProducts).catch((e) => { msg(e.message); setProducts([]) }), [api, msg])
  const reload = useCallback(async () => {
    // Supabase بيرجّع لحد 1000 سطر في المرة — فبنجيب على دفعات لحد ما يخلصوا (من غير حد)
    const getAll = async (table) => {
      const out = []
      for (let from = 0; ; from += 1000) {
        const page = await api(`/rest/v1/${table}?select=*&order=created_at.desc&offset=${from}&limit=1000`)
        out.push(...(page || []))
        if (!page || page.length < 1000) return out
      }
    }
    const getOrders = () => getAll('orders')
    try {
      const [o, m] = await Promise.all([getOrders(), getAll('messages')])
      // أي طلب اتحفظ مؤقتًا كرسالة بيتنقل لـ«الطلبات» ويختفي من «الرسائل»
      const pending = m.filter(isOrderMsg)
      const moved = pending.length ? await importOrderMessages(api, pending) : 0
      setOrders(moved ? await getOrders() : o)
      setMessages(m.filter((x) => !isOrderMsg(x)))
      if (moved) msg(`اتنقل ${moved.toLocaleString('ar-EG')} طلب لـ«الطلبات».`, true)
    } catch (e) { msg(e.message); setOrders((x) => x || []); setMessages((x) => x || []) }
    api('/rest/v1/restock_requests?select=*&order=created_at.desc').then(setRestock).catch(() => {})
  }, [api, msg])
  useEffect(() => { if (ready) { reload(); reloadProducts() } }, [ready]) // eslint-disable-line react-hooks/exhaustive-deps
  // تحديث كل دقيقة عشان الطلبات الجديدة تظهر لوحدها
  useEffect(() => { if (!ready) return; const t = setInterval(reload, 60000); return () => clearInterval(t) }, [ready, reload])
  const loaded = orders && messages && products
  return loaded ? { orders, setOrders, messages, setMessages, products, reloadProducts, restock, reload } : null
}

const NAV = [
  ['overview', 'نظرة عامة', 'home', Overview],
  ['orders', 'الطلبات', 'orders', Orders],
  ['messages', 'الرسائل', 'messages', Messages],
  ['products', 'المنتجات', 'products', Products],
  ['restock', 'مستنيين منتج يتوفّر', 'bell', Restock],
  ['-', 'إعدادات الموقع'],
  ['home', 'الصفحة الرئيسية', 'page', HomePage],
  ['offers', 'العروض والشحن', 'offer', Offers],
  ['contact', 'بيانات التواصل', 'phone', Contact],
  ['texts', 'كلام باقي الصفحات', 'text', SiteTexts],
  ['seo', 'SEO وجوجل', 'search', Seo],
  ['team', 'فريق لوحة التحكم', 'users', Team],
]
const pageFromHash = () => { const h = location.hash.slice(1); return NAV.some((x) => x[0] === h && x[2]) ? h : 'overview' }

export default function AdminApp() {
  const { session, api, login, logout } = useApi()
  const { dark, toggleTheme } = useTheme()
  const [page, setPage] = useState(pageFromHash)
  const [focus, setFocus] = useState(null)
  const [admin, setAdmin] = useState(null)
  const [toast, setToast] = useState(null)
  const [menu, setMenu] = useState(false)
  const msg = useCallback((t, ok) => setToast(t ? { t, ok, k: Date.now() } : null), [])
  useEffect(() => { if (!toast) return; const x = setTimeout(() => setToast(null), toast.ok ? 3500 : 8000); return () => clearTimeout(x) }, [toast])
  useEffect(() => { document.title = 'لوحة التحكم | MASTER TOOLS'; document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar' }, [])
  useEffect(() => { const h = () => setPage(pageFromHash()); addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  useEffect(() => {
    if (!session) { setAdmin(null); return }
    api('/rest/v1/rpc/is_admin', { method: 'POST', body: {} }).then((ok) => { if (!ok) { msg(`الحساب ${session.email} مش ضمن فريق لوحة التحكم. اطلبي من الأدمن يضيفه من صفحة «فريق لوحة التحكم».`); logout() } setAdmin(!!ok) }).catch((e) => msg(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.access_token])
  const data = useData(api, msg, !!admin)
  const go = useCallback((p, item) => { setFocus(item || null); setMenu(false); if (location.hash !== `#${p}`) location.hash = p; setPage(p); scrollTo(0, 0) }, [])
  const clearFocus = useCallback(() => setFocus(null), [])
  // الرقم اللي جنب «الطلبات» و«مستنيين منتج»: الجديد من آخر مرة فتحتي الصفحة — بيختفي أول ما تدوسي عليها
  const [seen, setSeen] = useState(() => { try { return JSON.parse(localStorage.getItem('mt-adm-seen') || '{}') } catch { return {} } })
  useEffect(() => {
    if (page !== 'orders' && page !== 'restock') return
    const next = { ...seen, [page]: new Date().toISOString() }
    setSeen(next); try { localStorage.setItem('mt-adm-seen', JSON.stringify(next)) } catch { /* */ }
  }, [page, data?.orders?.length, data?.restock?.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const Toast = toast && <div key={toast.k} className={`a-toast${toast.ok ? '' : ' bad'}`} role="status"><span>{toast.t}</span><button onClick={() => setToast(null)} aria-label="قفل"><Icon n="close" s={16} /></button></div>
  if (!session) return <div className="adm a-out">{Toast}<Login onLogin={login} /></div>

  const after = (list, k) => list.filter((x) => !seen[k] || String(x.created_at || '') > seen[k]).length
  const badge = data && { orders: page === 'orders' ? 0 : after(data.orders.filter((o) => o.status === 'new'), 'orders'), messages: data.messages.filter((m) => !m.is_read).length, restock: page === 'restock' ? 0 : after(data.restock, 'restock') }
  const cur = NAV.find((x) => x[0] === page)
  const View = cur[3]
  return (
    <div className="adm a-shell">
      <aside className={`a-side${menu ? ' open' : ''}`}>
        <div className="a-brand"><img src="/img/logo-160.webp" alt="MASTER TOOLS" /><span>لوحة التحكم</span></div>
        <nav>{NAV.map(([k, l, ic]) => ic ? (
          <a key={k} href={`#${k}`} className={page === k ? 'on' : ''} aria-current={page === k ? 'page' : undefined} onClick={(e) => { e.preventDefault(); go(k) }}>
            <Icon n={ic} /><span>{l}</span>{badge?.[k] > 0 && <em>{badge[k].toLocaleString('ar-EG')}</em>}
          </a>) : <p key={k}>{l}</p>)}</nav>
        <div className="a-me">
          <a className="a-navbtn" href="/" target="_blank" rel="noreferrer"><Icon n="ext" />افتحي الموقع</a>
          <button className="a-navbtn" onClick={toggleTheme}><Icon n={dark ? 'sun' : 'moon'} />{dark ? 'الوضع النهاري' : 'الوضع الليلي'}</button>
          <button className="a-navbtn" onClick={logout}><Icon n="out" />خروج</button>
          <small>{session.email}</small>
        </div>
      </aside>
      {menu && <div className="a-scrim" onClick={() => setMenu(false)} />}
      <main className="a-main">
        <header className="a-top">
          <button className="a-icon-btn only-s" onClick={() => setMenu(true)} aria-label="القايمة"><Icon n="menu" /></button>
          <h1>{cur[1]}</h1>
          {data && ['overview', 'orders', 'messages'].includes(page) && <button className="a-btn sm" onClick={() => { data.reload(); msg('اتحدّثت.', true) }}>تحديث</button>}
        </header>
        {!admin ? <p className="muted a-pad">جاري التحقق…</p> : !data ? <div className="a-skel"><span /><span /><span /></div>
          : <View api={api} msg={msg} data={data} go={go} focus={focus} clearFocus={clearFocus} />}
      </main>
      {Toast}
    </div>
  )
}
