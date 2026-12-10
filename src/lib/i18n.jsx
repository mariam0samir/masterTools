import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { DICT } from './dict'
import { CONFIG } from './config'

const Ctx = createContext(null)
const saved = () => { try { return JSON.parse(localStorage.getItem('mt-lang') || '"ar"') } catch { return 'ar' } }

export function LangProvider({ children }) {
  const [lang, setLang] = useState(saved() === 'en' ? 'en' : 'ar')
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try { localStorage.setItem('mt-lang', JSON.stringify(lang)) } catch {}
  }, [lang])
  const value = useMemo(() => {
    const t = (k, vars) => {
      let s = DICT[lang][k] ?? DICT.ar[k] ?? k
      if (vars && typeof s === 'string') for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, b)
      return s
    }
    // نص المنتج/الإعداد باللغة الحالية: tx(p, 'name') → p.name_ar أو p.name_en
    const tx = (o, f) => (o ? o[`${f}_${lang}`] || o[`${f}_ar`] || '' : '')
    const money = (n) => `${Number(n || 0).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG')} ${CONFIG.CURRENCY[lang]}`
    return { lang, ar: lang === 'ar', t, tx, money, toggle: () => setLang((l) => (l === 'ar' ? 'en' : 'ar')) }
  }, [lang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
export const useLang = () => useContext(Ctx)
