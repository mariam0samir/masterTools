import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { DICT } from './dict'
import { CONFIG } from './config'
import { useSettings } from './store'

// النص الحالي من برّه الـ hooks: T('key') — بيتحدّث مع كل تغيير للغة أو للنصوص من لوحة التحكم
let CUR = { lang: 'ar', texts: {} }
const pick = (lang, texts, k) => texts?.[lang]?.[k] || DICT[lang][k] || texts?.ar?.[k] || DICT.ar[k] || k
export const T = (k, vars) => fill(pick(CUR.lang, CUR.texts, k), vars)
const fill = (s, vars) => { if (vars && typeof s === 'string') for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, b); return s }

const Ctx = createContext(null)
const saved = () => { try { return JSON.parse(localStorage.getItem('mt-lang') || '"ar"') } catch { return 'ar' } }

export function LangProvider({ children }) {
  const [lang, setLang] = useState(saved() === 'en' ? 'en' : 'ar')
  // النصوص اللي اتعدّلت من لوحة التحكم (settings.texts = { ar: {key: نص}, en: {...} })
  const texts = useSettings()?.texts || {}
  CUR = { lang, texts }
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try { localStorage.setItem('mt-lang', JSON.stringify(lang)) } catch {}
  }, [lang])
  const value = useMemo(() => {
    const t = (k, vars) => fill(pick(lang, texts, k), vars)
    // نص المنتج/الإعداد باللغة الحالية: tx(p, 'name') → p.name_ar أو p.name_en
    const tx = (o, f) => (o ? o[`${f}_${lang}`] || o[`${f}_ar`] || '' : '')
    const money = (n) => `${Number(n || 0).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG')} ${CONFIG.CURRENCY[lang]}`
    return { lang, ar: lang === 'ar', t, tx, money, toggle: () => setLang((l) => (l === 'ar' ? 'en' : 'ar')) }
  }, [lang, texts])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useLang = () => useContext(Ctx)
