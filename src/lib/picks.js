// المنتجات اللي اتختارت لكل سكشن من لوحة التحكم (الصفحة الرئيسية ← الأقسام)
// لو ما اتختارش حاجة للسكشن، بيرجع null والسكشن بيعرض منتجاته التلقائية
import { useProducts, useSettings } from './store'

export function usePicks(key) {
  const all = useProducts()
  const slugs = useSettings().home?.picks?.[key]
  if (!Array.isArray(slugs) || !slugs.length) return null
  const list = slugs.map((s) => all.find((p) => p.slug === s)).filter(Boolean)
  return list.length ? list : null
}
export function usePick1(key, fallbackSlug) {
  const all = useProducts()
  const picked = usePicks(key)
  return picked?.[0] || all.find((p) => p.slug === fallbackSlug) || null
}

// صور الأقسام: لو اتغيّرت من لوحة التحكم (الصفحة الرئيسية ← الأقسام ← الصور) بنستخدم الجديدة
export function useImg(slot, def) {
  const u = useSettings().home?.imgs?.[slot]
  return typeof u === 'string' && u ? u : def
}
