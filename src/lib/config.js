// القيم بتتقري من ملف .env (أو من Environment Variables في Vercel)
export const CONFIG = {
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || '',
  SUPABASE_KEY: import.meta.env.VITE_SUPABASE_KEY || '',
  WHATSAPP: import.meta.env.VITE_WHATSAPP || '',
  CURRENCY: { ar: 'ج.م', en: 'EGP' },
}
