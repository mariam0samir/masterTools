// الهيدر اللي بيظهر في أول الهوم للزوار.
// الاختيارات: 'torch' | 'video' | 'giant' | 'colors' | 'case' | 'parallax' | 'split' | 'tak' | 'word'
// (في وضع التطوير فيه زرار «الهيدر» تحت تقلّبي بيه — بس اللي بيتنشر هو اللي مكتوب هنا)
export const DEFAULT_HERO = 'video'

// أقسام الصفحة الرئيسية بالترتيب — بيظهروا في لوحة التحكم ← الصفحة الرئيسية عشان تخفي اللي مش عايزاه
export const HOME_SECTIONS = [
  ['products', 'منتجاتنا (الكروت والتابات)'], ['ticker', 'شريط المميزات المتحرك'], ['hero', 'سلايدر المسدسات'], ['services', 'المميزات (الدفع عند الاستلام…)'],
  ['deals', 'حيطة العروض'], ['tagline', 'الجملة الكبيرة'], ['offer', 'بانر العرض'], ['cartoon', 'طَقّة واحدة (المسدس الأحمر)'], ['showcase', 'معرض المنتجات'],
  ['fasten', 'ثبّتها في ثانية'], ['story', 'كل تفصيلة محسوبة'], ['unpack', 'افتح الشنطة'],
  ['spotlight', 'سبوت لايت'], ['gallery', 'الجاليري'],
  ['why', 'ليه ماستر تولز؟'], ['cta', 'محتاج مساعدة تختار؟ (الفورم)'], ['brands', 'شريط اللوجوهات'],
]

// السكاشن اللي بتعرض منتجات — كل واحد ممكن تختاري منتجاته من لوحة التحكم
// many = أكتر من منتج، one = منتج واحد، auto = اللي بيظهر لو ما اخترتيش
export const PICKABLE = {
  products: { many: true, auto: 'كل المنتجات الظاهرة' },
  hero: { many: true, auto: 'المسدسات التلاتة + صورة الألوان' },
  deals: { note: 'منتجاته بتتظبط من «العروض والشحن»' },
  offer: { note: 'منتجه بيتظبط من «العروض والشحن»' },
  cartoon: { many: false, auto: 'المسدس الأحمر' },
  showcase: { many: true, auto: 'كل المنتجات اللي صورها مقصوصة + الشنطة' },
  unpack: { many: false, auto: 'الطقم الكامل في شنطة' },
  spotlight: { many: true, auto: 'المسدسات والأطقم' },
  gallery: { many: true, auto: 'صور ثابتة مختارة', hint: 'كل صور المنتجات اللي تختاريها بتلف في الشريطين' },
  why: { many: true, auto: 'كل المسدسات (لحساب «تبدأ من»)' },
}

// ترتيب الأقسام: الترتيب المتحفظ من اللوحة + أي قسم جديد في آخره
export function orderSections(order) {
  const keys = HOME_SECTIONS.map(([k]) => k)
  const saved = Array.isArray(order) ? order.filter((k) => keys.includes(k)) : []
  return [...saved, ...keys.filter((k) => !saved.includes(k))]
}

// أشكال الهيدر اللي ممكن تتختار من لوحة التحكم
export const HERO_OPTIONS = [
  ['video', 'الفيديو'], ['torch', 'الكشاف في الضلمة'], ['giant', 'المسدس العملاق'], ['colors', 'سلايدر الألوان'], ['case', 'الشنطة بتتفتح'],
  ['parallax', 'طبقات 3D مع الماوس'], ['split', 'الشاشة المقسومة'], ['tak', '«طَق» دق المسمار'], ['word', 'الكلام الضخم'],
]
