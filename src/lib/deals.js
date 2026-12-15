// قايمة العروض (نفسها في «حيطة العروض» في الرئيسية وفي صفحة /offers)
// من لوحة التحكم ← العروض والشحن. لو مفيش منتجات متختارة: DEFAULT_DEALS + أي منتج عليه خصم
import { useEffect, useState } from 'react'
import { useProducts, useSettings } from './store'
import { DEFAULT_DEALS } from '../data/defaults'

export function useNow(on) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { if (!on) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [on])
  return now
}

export function useDealItems() {
  const all = useProducts()
  const cfg = useSettings().deals || {}
  const list = cfg.items?.length ? cfg.items : DEFAULT_DEALS
  const now = useNow(list.some((x) => x.ends_at))
  const items = list.map((x) => ({ ...x, p: all.find((p) => p.slug === x.slug) }))
    .filter((x) => x.p && x.p.active !== false && (!x.ends_at || new Date(x.ends_at).getTime() > now))
  if (!cfg.items?.length) all.filter((p) => p.old_price > p.price && !items.some((x) => x.slug === p.slug)).forEach((p) => items.push({ slug: p.slug, p }))
  return { items: cfg.active === false ? [] : items, cfg, now }
}

export const dealMath = (p) => {
  const save = p.old_price > p.price ? p.old_price - p.price : 0
  const off = save ? Math.round((save / p.old_price) * 100) : 0
  return { save, off }
}

export function timeLeft(end, now) {
  if (!end) return null
  const d = new Date(end).getTime() - now
  if (!(d > 0)) return null
  return { d: Math.floor(d / 864e5), h: Math.floor(d / 36e5) % 24, m: Math.floor(d / 6e4) % 60, s: Math.floor(d / 1e3) % 60 }
}
