// المنتجات والإعدادات (من Supabase أو البيانات الاحتياطية) + السلة والمفضلة
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { CONFIG, toIntl } from './config'
import { FALLBACK_PRODUCTS, FALLBACK_SETTINGS } from '../data/defaults'

/* ---------- Supabase عن طريق REST (من غير مكتبة = موقع أخف) ---------- */
export const sbReady = () => !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY)
export async function sb(path, { method = 'GET', body, headers = {}, token } = {}) {
  const h = { apikey: CONFIG.SUPABASE_KEY, 'Content-Type': 'application/json', ...headers }
  if (token) h.Authorization = `Bearer ${token}`
  const r = await fetch(`${CONFIG.SUPABASE_URL}${path}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined })
  const txt = await r.text()
  const data = txt ? JSON.parse(txt) : null
  if (!r.ok) throw new Error(data?.message || data?.msg || data?.error_description || `HTTP ${r.status}`)
  return data
}
export const waLink = (text = '') => `https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(text)}`

const ContentCtx = createContext({ products: FALLBACK_PRODUCTS, settings: FALLBACK_SETTINGS, ready: false })
export function ContentProvider({ children }) {
  const [state, setState] = useState({ products: FALLBACK_PRODUCTS, settings: FALLBACK_SETTINGS, ready: !sbReady() })
  useEffect(() => {
    if (!sbReady()) return
    Promise.all([
      sb('/rest/v1/products?select=*&active=eq.true&order=sort.asc').catch(() => null),
      sb('/rest/v1/settings?select=key,value').catch(() => null),
    ]).then(([p, s]) => {
      const settings = { ...FALLBACK_SETTINGS }
      ;(s || []).forEach((r) => { settings[r.key] = r.value })
      // رقم الواتساب من لوحة التحكم بيغطي على اللي في الكود
      if (settings.contact?.whatsapp) CONFIG.WHATSAPP = toIntl(settings.contact.whatsapp)
      setState({ products: p?.length ? p : FALLBACK_PRODUCTS, settings, ready: true })
    })
  }, [])
  return <ContentCtx.Provider value={state}>{children}</ContentCtx.Provider>
}
export const useProducts = () => useContext(ContentCtx).products
export const useSettings = () => useContext(ContentCtx).settings

/* ---------- السلة والمفضلة ---------- */
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } }
const CartCtx = createContext(null)
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => load('mt-cart', []))
  const [wish, setWish] = useState(() => load('mt-wish', []))
  const [open, setOpen] = useState(false)
  const [bump, setBump] = useState(0)
  useEffect(() => { try { localStorage.setItem('mt-cart', JSON.stringify(items)) } catch {} }, [items])
  // السلة بتتحدّث بأحدث سعر واسم وصورة من المنتجات (لو السعر اتغيّر بعد ما العميل حط المنتج في السلة)
  const products = useContext(ContentCtx).products
  useEffect(() => {
    setItems((list) => {
      let changed = false
      const next = list.map((i) => {
        const p = products.find((x) => x.slug === i.slug) || products.find((x) => x.id === i.id)
        if (!p) return i
        const n = { ...i, id: p.id, slug: p.slug, price: p.price, name_ar: p.name_ar, name_en: p.name_en, image: p.images?.[0] || i.image }
        if (n.id !== i.id || n.price !== i.price || n.name_ar !== i.name_ar || n.image !== i.image) changed = true
        return n
      })
      return changed ? next : list
    })
  }, [products])
  useEffect(() => { try { localStorage.setItem('mt-wish', JSON.stringify(wish)) } catch {} }, [wish])
  const value = useMemo(() => ({
    items, wish, open, setOpen, bump,
    count: items.reduce((a, i) => a + i.qty, 0),
    subtotal: items.reduce((a, i) => a + i.qty * i.price, 0),
    add: (p, qty = 1) => {
      setItems((list) => {
        const it = list.find((i) => i.id === p.id)
        if (it) return list.map((i) => (i.id === p.id ? { ...i, qty: Math.min(99, i.qty + qty) } : i))
        return [...list, { id: p.id, slug: p.slug, qty, price: p.price, name_ar: p.name_ar, name_en: p.name_en, image: p.images?.[0] }]
      })
      setBump((b) => b + 1)
    },
    setQty: (id, q) => setItems((list) => (q < 1 ? list.filter((i) => i.id !== id) : list.map((i) => (i.id === id ? { ...i, qty: Math.min(99, q) } : i)))),
    remove: (id) => setItems((list) => list.filter((i) => i.id !== id)),
    clear: () => setItems([]),
    toggleWish: (id) => setWish((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id])),
  }), [items, wish, open, bump])
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>
}
export const useCart = () => useContext(CartCtx)

// صورة المنتج بدون خلفية (للعرض على خلفية) ولا صورة فوتوغرافية؟
export const isCutout = (src) => /-(1200|cut)\.webp$/.test(src || '')
