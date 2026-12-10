// الوضع الليلي: بيتحفظ في المتصفح، وأول مرة بياخد إعداد الجهاز
import { createContext, useContext, useEffect, useState } from 'react'

const Ctx = createContext({ dark: false, toggleTheme: () => {} })
const initial = () => {
  try { const v = JSON.parse(localStorage.getItem('mt-theme') || 'null'); if (v) return v === 'dark' } catch {}
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches
}
export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(initial)
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111827' : '#ffffff')
    try { localStorage.setItem('mt-theme', JSON.stringify(dark ? 'dark' : 'light')) } catch {}
  }, [dark])
  return <Ctx.Provider value={{ dark, toggleTheme: () => setDark((d) => !d) }}>{children}</Ctx.Provider>
}
export const useTheme = () => useContext(Ctx)
