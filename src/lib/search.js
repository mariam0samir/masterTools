// بحث المنتجات — مش حساس للتشكيل ولا الهمزات ولا «ال»، وبيفهم الكلمات المشابهة (أحمر = red، شنطة = بوكس…)
// وبيسامح في غلطة حرف واحد في الكلمات الطويلة.

const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g
export function norm(s = '') {
  return String(s)
    .toLowerCase()
    .replace(TASHKEEL, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}
// «المسدس» = «مسدس»، «والزيت» = «زيت»
const stem = (w) => w.replace(/^(وال|بال|فال|لل|ال)(?=.)/, '')
// الكلام اللي اتكتب لسه مش كفاية للبحث (زي «ال» لوحدها)؟
export const tooShort = (q) => norm(q).split(' ').filter(Boolean).map(stem).filter((w) => w && !/^(وال|بال|فال|لل|ال)$/.test(w)).join('').length < 2

// كلمات بنفس المعنى — أي كلمة في المجموعة بتلاقي الباقي
const SYN = [
  ['مسدس', 'مسدسات', 'gun', 'tool', 'tools', 'nailer', 'تثبيت', 'fastening'],
  ['احمر', 'حمرا', 'حمراء', 'red'], ['اصفر', 'صفرا', 'صفراء', 'yellow'], ['برتقالي', 'برتقاني', 'اورنج', 'orange'],
  ['شنطه', 'شنط', 'بوكس', 'علبه', 'صندوق', 'case', 'box', 'bag'],
  ['طقم', 'اطقم', 'كيت', 'kit', 'kits', 'set'],
  ['نظاره', 'نضاره', 'glasses', 'goggles', 'امان', 'حمايه', 'safety'],
  ['مسامير', 'مسمار', 'nails', 'nail'], ['زيت', 'oil', 'زجاجه', 'bottle'], ['فرشاه', 'فرشه', 'فرشايه', 'brush'],
  ['سوست', 'سوسته', 'spring', 'springs', 'غيار', 'قطع', 'parts', 'اصلاح', 'repair'],
  ['معدن', 'معدني', 'حديد', 'metal', 'steel'], ['اقتصادي', 'رخيص', 'economy', 'cheap'],
].map((g) => g.map(norm))
const synonyms = (w) => SYN.find((g) => g.some((x) => x === w || (w.length > 3 && x.startsWith(w)))) || [w]

// غلطة حرف واحد (زيادة / ناقص / مختلف)
function oneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0, j = 0, e = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++e > 1) return false
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++ }
  }
  return e + (a.length - i) + (b.length - j) <= 1
}

function wordHit(token, words) {
  for (const w of words) {
    if (w.startsWith(token) || (token.length > 2 && w.includes(token))) return 1
  }
  if (token.length >= 4) for (const w of words) if (oneEdit(token, w) || (w.length > token.length && oneEdit(token, w.slice(0, token.length)))) return 0.6
  return 0
}

// t = دالة الترجمة عشان اسم القسم يدخل في البحث
export function searchProducts(products, query, t = (k) => k) {
  const tokens = norm(query).split(' ').filter(Boolean).map(stem).filter((w) => w && !/^(وال|بال|فال|لل|ال)$/.test(w))
  if (!tokens.length) return products
  const scored = []
  for (const p of products) {
    const both = (txt) => norm(txt).split(' ').flatMap((w) => { const s = stem(w); return s === w ? [w] : [w, s] })
    const name = both(`${p.name_ar} ${p.name_en}`)
    const rest = both([p.desc_ar, p.desc_en, p.slug.replace(/-/g, ' '), t(`cat.${p.category}`), p.category,
      ...(p.specs || []).flatMap((s) => [s.v_ar, s.v_en])].join(' '))
    let score = 0, ok = true
    for (const tok of tokens) {
      let best = 0
      for (const s of synonyms(tok)) best = Math.max(best, wordHit(s, name) * 3, wordHit(s, rest))
      if (!best) { ok = false; break }
      score += best
    }
    if (ok) scored.push([score, p])
  }
  return scored.sort((a, b) => b[0] - a[0] || (a[1].sort ?? 99) - (b[1].sort ?? 99)).map((x) => x[1])
}
