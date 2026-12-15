// القيم بتتقري من ملف .env (أو من Environment Variables في Vercel)
// بيحوّل أي صيغة للرقم المصري (01…، +20…، 0020…) لصيغة واتساب الدولية
export function toIntl(n) {
  const d = String(n).replace(/\D/g, '').replace(/^00/, '')
  return d.startsWith('0') ? '20' + d.slice(1) : d
}

export const CONFIG = {
  get PHONE() { return this.WHATSAPP.startsWith('20') ? '0' + this.WHATSAPP.slice(2) : '+' + this.WHATSAPP }, // الرقم زي ما بيتكتب في مصر (01…)
  // القيم دي عامة (بتظهر في كود أي موقع بيستخدمها) — متكتبة هنا عشان الموقع يشتغل من غير إعدادات في Vercel.
  // ⚠️ هنا الـ publishable key بس — أبدًا مفتاح secret / service_role
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || 'https://uoliteimashwdpxalmbt.supabase.co',
  SUPABASE_KEY: import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_2KDn40HsImyfGeqG21ocOA_u0c3spma',
  // رقم واتساب بالصيغة الدولية من غير + (01028747266 ← 201028747266)
  WHATSAPP: toIntl(import.meta.env.VITE_WHATSAPP || '01028747266'),
  // فورم التواصل بيتبعت على إيميل: حطي لينك الخدمة (Web3Forms / Formspree / FormSubmit / سكريبت PHP بتاعك)
  FORM_ENDPOINT: import.meta.env.VITE_FORM_ENDPOINT || '',
  FORM_KEY: import.meta.env.VITE_FORM_KEY || '', // access_key لو بتستخدمي Web3Forms
  // Google Form: اللينك اللي بيطلع من «Get pre-filled link» (الشرح في FORMS-SETUP.md)
  // فورم «طلبات ورسايل MASTER TOOLS» على mastertools012@gmail.com — كل طلب بيتسجّل سطر في الشيت + جوجل بيبعت إيميل
  GFORM: import.meta.env.VITE_GFORM || 'https://docs.google.com/forms/d/e/1FAIpQLSc8rJfqCRL1PZ3ZWgotHPRvAgdZ8QMCKJHxPg24hOzrEoVZhQ/viewform?usp=pp_url&entry.694585580=type&entry.1180830977=order&entry.844079011=name&entry.1701821873=phone&entry.228195324=address&entry.307550066=products&entry.960867972=total&entry.1412297420=message',
  // EmailJS: من لوحة EmailJS (Email Services / Email Templates / Account → Public Key)
  EMAILJS_SERVICE: import.meta.env.VITE_EMAILJS_SERVICE || 'service_mastertools',
  EMAILJS_TEMPLATE: import.meta.env.VITE_EMAILJS_TEMPLATE || 'template_ecj7r9g',
  EMAILJS_KEY: import.meta.env.VITE_EMAILJS_KEY || 'SVGerpSTozxcGQDKd', // Public Key بس
  // الإيميل اللي الفورمز والطلبات بتوصله (FormSubmit) — مش محتاج مفتاح
  FORM_EMAIL: import.meta.env.VITE_FORM_EMAIL || 'mastertools012@gmail.com',
  CURRENCY: { ar: 'ج.م', en: 'EGP' },
}
