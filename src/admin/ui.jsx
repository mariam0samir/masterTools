// أدوات مشتركة للوحة التحكم
import { useEffect, useState } from 'react'

const P = {
  home: 'M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10',
  orders: 'M6 7h12l-1 13H7L6 7Zm3 0V5a3 3 0 0 1 6 0v2',
  messages: 'M4 5h16v11H8l-4 4V5Z',
  products: 'M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Zm0 0v18M3 7.5l9 4.5 9-4.5',
  image: 'M3 3h18v18H3zM21 15l-5-5L5 21M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3',
  text: 'M4 7V4h16v3M9 20h6M12 4v16',
  page: 'M4 4h16v16H4zM4 9h16M9 9v11',
  offer: 'M20 12 12 20l-8-8V4h8l8 8ZM8 8h.01',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2Zm4 4h4',
  search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 5 5',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  trash: 'M5 7h14M10 7V4h4v3m-7 0 1 13h8l1-13',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z',
  upload: 'M12 16V4m0 0-4 4m4-4 4 4M4 16v4h16v-4',
  ext: 'M14 4h6v6m0-6-9 9M18 14v6H4V6h6',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  moon: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10Z',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-4v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4',
  wa: 'M4 20l1.3-4A8 8 0 1 1 8.4 19L4 20Z',
  back: 'M9 6l6 6-6 6',
  copy: 'M8 8h12v12H8zM4 16V4h12',
  box: 'M4 8h16v12H4zM2 4h20v4H2zM10 12h4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14a7 7 0 0 1 4 6',
}
export const Icon = ({ n, s = 20 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>
)

export const money = (n) => `${Number(n || 0).toLocaleString('ar-EG')} ج.م`
export const fullDate = (d) => new Date(d).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' })
export function ago(d) {
  const m = Math.round((Date.now() - new Date(d)) / 60000)
  if (m < 1) return 'دلوقتي'
  if (m < 60) return `من ${m.toLocaleString('ar-EG')} دقيقة`
  const h = Math.round(m / 60)
  if (h < 24) return `من ${h.toLocaleString('ar-EG')} ساعة`
  const days = Math.round(h / 24)
  if (days < 7) return days === 1 ? 'امبارح' : `من ${days.toLocaleString('ar-EG')} أيام`
  return new Date(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })
}
// بحث عربي بسيط: من غير تشكيل، والهمزات والتاء المربوطة واحد
export const fold = (s) => String(s || '').toLowerCase().replace(/[ً-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))

export const STATUS = { new: 'جديد', confirmed: 'متأكد', shipped: 'اتشحن', delivered: 'اتسلّم', cancelled: 'ملغي' }
export const Pill = ({ s }) => <span className={`a-pill st-${s}`}>{STATUS[s] || s}</span>

export const CATS = { fastening: 'أدوات تثبيت', kits: 'أطقم', safety: 'أدوات حماية', accessories: 'إكسسوارات وقطع غيار' }

export function Pager({ page, pages, set, total, label }) {
  if (pages <= 1) return total ? <p className="a-pager muted">{total.toLocaleString('ar-EG')} {label}</p> : null
  return (
    <div className="a-pager">
      <span className="muted">{total.toLocaleString('ar-EG')} {label} — صفحة {(page + 1).toLocaleString('ar-EG')} من {pages.toLocaleString('ar-EG')}</span>
      <button className="a-btn sm" disabled={page === 0} onClick={() => set(page - 1)}>السابقة</button>
      <button className="a-btn sm" disabled={page >= pages - 1} onClick={() => set(page + 1)}>اللي بعدها</button>
    </div>
  )
}
export function usePaged(list, size, deps = []) {
  const [page, setPage] = useState(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPage(0), deps)
  const pages = Math.max(1, Math.ceil(list.length / size))
  const p = Math.min(page, pages - 1)
  return { rows: list.slice(p * size, p * size + size), page: p, pages, setPage }
}

// زرار حذف بخطوتين بدل نافذة المتصفح
export function SureButton({ onYes, children = 'حذف', className = 'a-btn danger' }) {
  const [ask, setAsk] = useState(false)
  useEffect(() => { if (!ask) return; const t = setTimeout(() => setAsk(false), 4000); return () => clearTimeout(t) }, [ask])
  return ask
    ? <button type="button" className={className + ' sure'} onClick={() => { setAsk(false); onYes() }}>متأكدة؟ دوسي تاني</button>
    : <button type="button" className={className} onClick={() => setAsk(true)}><Icon n="trash" s={17} />{children}</button>
}

export const Empty = ({ icon, title, children }) => (
  <div className="a-empty"><Icon n={icon} s={34} /><b>{title}</b>{children && <p>{children}</p>}</div>
)

export function Search({ value, set, placeholder }) {
  return (
    <label className="a-search"><Icon n="search" s={18} />
      <input type="search" value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </label>
  )
}

// ضغط الصورة لـ WebP (أقصى عرض 1600) قبل الرفع
export async function compress(file) {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob(res, 'image/webp', 0.82))
}

// تاريخ من قاعدة البيانات ← قيمة لخانة datetime-local (بتوقيت الجهاز)
export function toLocalInput(v) {
  if (!v) return ''
  const d = new Date(v); if (isNaN(d)) return ''
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
