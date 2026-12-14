// بيانات احتياطية — بتظهر لو Supabase لسه مش متوصل. الأسعار أمثلة: عدّليها من لوحة التحكم.
// images[0] = صورة المنتج بدون خلفية، images[1] = الصورة اللي بتظهر لما الكارت يتقلب.
export const FALLBACK_PRODUCTS = [
  {
    id: 'demo-yellow', slug: 'fastening-tool-yellow', sort: 2, created_at: '2026-12-13', sold: 120, active: true, featured: true,
    category: 'fastening', badge: 'new', stock: 25,
    name_ar: 'مسدس تثبيت قلب معدن — أصفر', name_en: 'Metal-Core Fastening Tool — Yellow',
    desc_ar: 'مسدس قلبه معدن، بييجي في شنطة ومعاه طقم إصلاح ونظارة أمان وفرشاة وزجاجة زيت و10 مسامير.',
    desc_en: 'A fastening tool with a metal core. Comes in a case with a repair kit, safety glasses, a brush, an oil bottle and 10 nails.',
    price: 500, old_price: null,
    images: ['/img/yellow-1200.webp', '/img/kit-black-cut.webp', '/img/flatlay-cut.webp'],
    specs: [
      { k_ar: 'الخامة', k_en: 'Material', v_ar: 'قلب معدن', v_en: 'Metal core' },
      { k_ar: 'محتويات العلبة', k_en: 'In the box', v_ar: 'المسدس، الشنطة، طقم إصلاح، نظارة أمان، فرشاة، زجاجة زيت، 10 مسامير', v_en: 'Tool, case, repair kit, safety glasses, brush, oil bottle, 10 nails' },
      { k_ar: 'اللون', k_en: 'Colour', v_ar: 'أصفر / أسود', v_en: 'Yellow / black' },
      { k_ar: 'بلد الصنع', k_en: 'Made in', v_ar: 'الصين', v_en: 'China' },
    ],
  },
  {
    id: 'demo-orange', slug: 'fastening-tool-orange', sort: 3, created_at: '2026-12-13', sold: 60, active: true, featured: true,
    category: 'fastening', badge: 'new', stock: 18,
    name_ar: 'مسدس تثبيت اقتصادي قلب معدن — برتقالي', name_en: 'Economy Metal-Core Fastening Tool — Orange',
    desc_ar: 'مسدس اقتصادي قلبه معدن، ومعاه طقم إصلاح بس.',
    desc_en: 'An economy fastening tool with a metal core. Comes with a repair kit only.',
    price: 350, old_price: null,
    images: ['/img/orange-1200.webp', '/img/parts2-cut.webp'],
    specs: [
      { k_ar: 'الخامة', k_en: 'Material', v_ar: 'قلب معدن', v_en: 'Metal core' },
      { k_ar: 'محتويات العلبة', k_en: 'In the box', v_ar: 'المسدس، طقم إصلاح', v_en: 'Tool, repair kit' },
      { k_ar: 'اللون', k_en: 'Colour', v_ar: 'برتقالي / أسود', v_en: 'Orange / black' },
      { k_ar: 'بلد الصنع', k_en: 'Made in', v_ar: 'الصين', v_en: 'China' },
    ],
  },
  {
    id: 'demo-red', slug: 'fastening-tool-red', sort: 1, created_at: '2026-12-13', sold: 30, active: true, featured: true,
    category: 'fastening', badge: 'new', stock: 15,
    name_ar: 'مسدس تثبيت معدني — أحمر', name_en: 'Metal Fastening Tool — Red',
    desc_ar: 'مسدس معدن من الداخل والخارج، وده الأقوى في مجموعة ماستر تولز. بييجي في شنطة ومعاه طقم إصلاح ونظارة أمان وفرشاة وزجاجة زيت و10 مسامير.',
    desc_en: 'Metal inside and out — the strongest tool in the MASTER TOOLS range. Comes in a case with a repair kit, safety glasses, a brush, an oil bottle and 10 nails.',
    price: 700, old_price: null,
    images: ['/img/red-1200.webp', '/img/kit-red-cut.webp', '/img/case-red-cut.webp'],
    specs: [
      { k_ar: 'الخامة', k_en: 'Material', v_ar: 'معدن من الداخل والخارج', v_en: 'Metal inside and out' },
      { k_ar: 'محتويات العلبة', k_en: 'In the box', v_ar: 'المسدس، الشنطة، طقم إصلاح، نظارة أمان، فرشاة، زجاجة زيت، 10 مسامير', v_en: 'Tool, case, repair kit, safety glasses, brush, oil bottle, 10 nails' },
      { k_ar: 'اللون', k_en: 'Colour', v_ar: 'أحمر / معدني', v_en: 'Red / metal' },
      { k_ar: 'بلد الصنع', k_en: 'Made in', v_ar: 'الصين', v_en: 'China' },
    ],
  },
  {
    id: 'demo-kit', slug: 'complete-kit-case', sort: 4, created_at: '2026-11-20', sold: 90, active: true, featured: true,
    category: 'kits', badge: 'sale', stock: 10,
    name_ar: 'الطقم الكامل في شنطة', name_en: 'Complete Kit in Case',
    desc_ar: 'كل اللي تحتاجه في شنطة واحدة: المسدس ونظارة الأمان والإكسسوارات وقطع الغيار.',
    desc_en: 'Everything in one case: the tool, safety glasses, accessories and spare parts.',
    price: 1650, old_price: 1950,
    images: ['/img/kit-red-cut.webp', '/img/case-red-cut.webp'],
    specs: [
      { k_ar: 'الشنطة', k_en: 'Case', v_ar: 'شنطة بلاستيك صلبة بمقبض', v_en: 'Hard plastic case with handle' },
      { k_ar: 'بلد الصنع', k_en: 'Made in', v_ar: 'الصين', v_en: 'China' },
    ],
  },
  // ── منتجات الإكسسوارات — الأسعار والمخزون أمثلة، عدّليها من لوحة التحكم ──
  {
    id: 'demo-yellow-kit', slug: 'yellow-kit-black-case', sort: 5, created_at: '2026-12-09', sold: 45, active: true, featured: true,
    category: 'kits', badge: 'new', stock: 12,
    name_ar: 'طقم المسدس الأصفر في شنطة', name_en: 'Yellow Tool Kit in Case',
    desc_ar: 'المسدس الأصفر مع نظارة الأمان و10 مسامير والفرشاة والزيت وقطع الغيار، في شنطة سودا.',
    desc_en: 'The yellow tool with safety glasses, 10 nails, brush, oil and spare parts, in a black case.',
    price: 1550, old_price: null,
    images: ['/img/kit-black-cut.webp', '/img/flatlay-cut.webp'],
    specs: [{ k_ar: 'الشنطة', k_en: 'Case', v_ar: 'شنطة سودا بمقبض', v_en: 'Black case with handle' }, { k_ar: 'بلد الصنع', k_en: 'Made in', v_ar: 'الصين', v_en: 'China' }],
  },
  {
    id: 'demo-glasses', slug: 'safety-glasses', sort: 6, created_at: '2026-12-05', sold: 70, active: true, featured: false,
    category: 'safety', badge: '', stock: 40,
    name_ar: 'نظارة أمان', name_en: 'Safety Glasses',
    desc_ar: 'نظارة أمان بعدسة شفافة وإطار أزرق.', desc_en: 'Safety glasses with a clear lens and a blue frame.',
    price: 150, old_price: null, images: ['/img/glasses-cut.webp'],
    specs: [{ k_ar: 'اللون', k_en: 'Colour', v_ar: 'أزرق / شفاف', v_en: 'Blue / clear' }],
  },
  {
    id: 'demo-parts', slug: 'spare-parts-pack', sort: 7, created_at: '2026-12-04', sold: 55, active: true, featured: false,
    category: 'accessories', badge: '', stock: 40,
    name_ar: 'طقم إصلاح — كيس قطع غيار', name_en: 'Repair Kit — Spare Parts Bag',
    desc_ar: 'كيس فيه قطع الغيار بس، زي ما في الصورة. المسدس والإكسسوارات مش معاه.', desc_en: 'A bag of spare parts only, as shown. The tool and accessories are not included.',
    price: 90, old_price: null, images: ['/img/parts2-cut.webp'], specs: [],
  },
  {
    id: 'demo-brush', slug: 'cleaning-brush', sort: 8, created_at: '2026-12-03', sold: 35, active: true, featured: false,
    category: 'accessories', badge: '', stock: 40,
    name_ar: 'فرشاة تنظيف', name_en: 'Cleaning Brush',
    desc_ar: 'فرشاة بسلك معدني لتنظيف المسدس.', desc_en: 'A wire-handled brush for cleaning the tool.',
    price: 60, old_price: null, images: ['/img/brush-cut.webp'], specs: [],
  },
  {
    id: 'demo-bottle', slug: 'oil-bottle', sort: 9, created_at: '2026-12-02', sold: 25, active: true, featured: false,
    category: 'accessories', badge: '', stock: 40,
    name_ar: 'زجاجة زيت', name_en: 'Oil Bottle',
    desc_ar: 'زجاجة بلاستيك ببزبوز، زي اللي جوه الطقم.', desc_en: 'A plastic bottle with a nozzle, like the one in the kit.',
    price: 40, old_price: null, images: ['/img/bottle-cut.webp'], specs: [],
  },
];

export const FALLBACK_SETTINGS = {
  announcement: {
    ar: ['الدفع عند الاستلام في كل المحافظات', 'خصم لفترة محدودة على الطقم الكامل', 'اطلب على واتساب في أي وقت'],
    en: ['Cash on delivery nationwide', 'Limited-time discount on the complete kit', 'Order on WhatsApp anytime'],
  },
  offer: { active: true, title_ar: 'عرض الشتاء', title_en: 'Winter offer', text_ar: 'خصم على الطقم الكامل لحد نهاية الشهر.', text_en: 'A discount on the complete kit until the end of the month.', ends_at: null, product_slug: 'complete-kit-case' },
  effects: { snow: 'off', sale_rain: false },
  shipping_fee: 75,
  // بيانات التواصل (بتتعدّل من لوحة التحكم ← بيانات التواصل). الفاضي مش بيظهر في الموقع
  contact: { whatsapp: '', email: '', address_ar: '', address_en: '', hours_ar: '', hours_en: '', facebook: '', instagram: '', tiktok: '', youtube: '', maps: '' },
  // الصفحة الرئيسية (لوحة التحكم ← الصفحة الرئيسية)
  home: { hero: '', video_url: '', poster_url: '', hidden: [], order: [], picks: {} },
  // حيطة العروض: لو ما اتظبطتش منتجات من لوحة التحكم بيظهر دول
  deals: { active: true, items: [] },
  // النصوص اللي اتغيّرت من لوحة التحكم ← النصوص: { ar: { key: 'نص' }, en: {...} }
  texts: { ar: {}, en: {} },
};

export const GOVERNORATES = [
  ['القاهرة', 'Cairo'], ['الجيزة', 'Giza'], ['الإسكندرية', 'Alexandria'], ['القليوبية', 'Qalyubia'], ['الشرقية', 'Sharqia'],
  ['الدقهلية', 'Dakahlia'], ['الغربية', 'Gharbia'], ['المنوفية', 'Monufia'], ['البحيرة', 'Beheira'], ['كفر الشيخ', 'Kafr El Sheikh'],
  ['دمياط', 'Damietta'], ['بورسعيد', 'Port Said'], ['الإسماعيلية', 'Ismailia'], ['السويس', 'Suez'], ['الفيوم', 'Faiyum'],
  ['بني سويف', 'Beni Suef'], ['المنيا', 'Minya'], ['أسيوط', 'Asyut'], ['سوهاج', 'Sohag'], ['قنا', 'Qena'], ['الأقصر', 'Luxor'],
  ['أسوان', 'Aswan'], ['البحر الأحمر', 'Red Sea'], ['الوادي الجديد', 'New Valley'], ['مطروح', 'Matrouh'],
  ['شمال سيناء', 'North Sinai'], ['جنوب سيناء', 'South Sinai'],
];

// عروض «حيطة العروض» الأساسية (لما مفيش منتجات متختارة من لوحة التحكم)
export const DEFAULT_DEALS = [
  { slug: 'complete-kit-case' },
  { slug: 'fastening-tool-yellow', label_ar: 'معاه شنطة ونظارة و١٠ مسامير', label_en: 'Case, glasses & 10 nails' },
  { slug: 'fastening-tool-orange', label_ar: 'الأوفر سعرًا', label_en: 'Best price' },
]
