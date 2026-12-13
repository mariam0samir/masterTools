// القيم بتتقري من ملف .env (أو من Environment Variables في Vercel)
export const CONFIG = {
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || '',
  SUPABASE_KEY: import.meta.env.VITE_SUPABASE_KEY || '',
  WHATSAPP: import.meta.env.VITE_WHATSAPP || '',
  // فورم التواصل بيتبعت على إيميل: حطي لينك الخدمة (Web3Forms / Formspree / FormSubmit / سكريبت PHP بتاعك)
  FORM_ENDPOINT: import.meta.env.VITE_FORM_ENDPOINT || '',
  FORM_KEY: import.meta.env.VITE_FORM_KEY || '', // access_key لو بتستخدمي Web3Forms
  CURRENCY: { ar: 'ج.م', en: 'EGP' },
}
