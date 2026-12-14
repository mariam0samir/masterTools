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
// البحث بيبدأ من أول حرف — الحرف الواحد بيدوّر على الكلمات اللي بتبدأ بيه
export const tooShort = (q) => !norm(q)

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
  const tokens = norm(query).split(' ').filter(Boolean).map(stem)
  if (!tokens.length) return products
  const scored = []
  // حرف أو حرفين: بيدوّر في أسماء المنتجات بس، على الكلمات اللي بتبدأ بيه (من غير «ال»)
  const oneChar = tokens.join('').length <= 2
  for (const p of products) {
    const both = (txt) => norm(txt).split(' ').flatMap((w) => { const s = stem(w); return s === w ? [w] : [w, s] })
    const name = both(`${p.name_ar} ${p.name_en}`)
    const rest = both([p.desc_ar, p.desc_en, p.slug.replace(/-/g, ' '), t(`cat.${p.category}`), p.category,
      ...(p.specs || []).flatMap((s) => [s.v_ar, s.v_en])].join(' '))
    if (oneChar) {
      const t1 = tokens.join('')
      const words = norm(`${p.name_ar} ${p.name_en}`).split(' ').map(stem)
      const at = words.findIndex((w) => w.startsWith(t1))
      if (at >= 0) scored.push([10 - at, p])
      continue
    }
    let score = 0, ok = true
    for (const tok of tokens) {
      let best = 0
      for (const s of synonyms(tok)) best = Math.max(best, wordHit(s, name) * 3, wordHit(s, rest))
      if (!best) { ok = false; break }
      score += best
    }
    if (ok) scored.push([score, p])
  }
  // لو فيه منتجات الكلمة في اسمها، منعرضش اللي الكلمة جاية في وصفها بس (عشان النتايج تبقى دقيقة)
  const best = Math.max(0, ...scored.map((x) => x[0]))
  return scored.filter((x) => x[0] >= best * 0.5).sort((a, b) => b[0] - a[0] || (a[1].sort ?? 99) - (b[1].sort ?? 99)).map((x) => x[1])
}
