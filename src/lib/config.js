// القيم بتتقري من ملف .env (أو من Environment Variables في Vercel)
// بيحوّل أي صيغة للرقم المصري (01…، +20…، 0020…) لصيغة واتساب الدولية
export function toIntl(n) {
  const d = String(n).replace(/\D/g, '').replace(/^00/, '')
  return d.startsWith('0') ? '20' + d.slice(1) : d
}

export const CONFIG = {
  get PHONE() { return this.WHATSAPP.startsWith('20') ? '0' + this.WHATSAPP.slice(2) : '+' + this.WHATSAPP }, // الرقم زي ما بيتكتب في مصر (01…)
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || '',
  SUPABASE_KEY: import.meta.env.VITE_SUPABASE_KEY || '',
  // رقم واتساب بالصيغة الدولية من غير + (01028747266 ← 201028747266)
  WHATSAPP: toIntl(import.meta.env.VITE_WHATSAPP || '01028747266'),
  // فورم التواصل بيتبعت على إيميل: حطي لينك الخدمة (Web3Forms / Formspree / FormSubmit / سكريبت PHP بتاعك)
  FORM_ENDPOINT: import.meta.env.VITE_FORM_ENDPOINT || '',
  FORM_KEY: import.meta.env.VITE_FORM_KEY || '', // access_key لو بتستخدمي Web3Forms
  // Google Form: اللينك اللي بيطلع من «Get pre-filled link» (الشرح في FORMS-SETUP.md)
  GFORM: import.meta.env.VITE_GFORM || '',
  // EmailJS: من لوحة EmailJS (Email Services / Email Templates / Account → Public Key)
  EMAILJS_SERVICE: import.meta.env.VITE_EMAILJS_SERVICE || '',
  EMAILJS_TEMPLATE: import.meta.env.VITE_EMAILJS_TEMPLATE || '',
  EMAILJS_KEY: import.meta.env.VITE_EMAILJS_KEY || '',
  // الإيميل اللي الفورمز والطلبات بتوصله (FormSubmit) — مش محتاج مفتاح
  FORM_EMAIL: import.meta.env.VITE_FORM_EMAIL || '',
  CURRENCY: { ar: 'ج.م', en: 'EGP' },
}
