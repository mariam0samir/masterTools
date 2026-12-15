import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'

// ═══════ SEO وقت الـ build ═══════
// رابط الموقع: من VITE_SITE_URL في .env أو Vercel، ولو مش موجود بياخد الدومين الأساسي اللي Vercel بيديه تلقائي.
// بيعمل: sitemap.xml + robots.txt + نسخة HTML لكل صفحة فيها العنوان والوصف والصورة بتاعتها
// (عشان واتساب وفيسبوك يعرضوا اللينك صح، لأنهم مش بيشغّلوا JavaScript).
export default function seo(env = {}) {
  let SITE = ''
  let outDir = 'dist'
  let root = process.cwd()
  const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return {
    name: 'mt-seo',
    configResolved(c) {
      const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
      SITE = (env.VITE_SITE_URL || (vercel ? `https://${vercel}` : '') || 'http://localhost:5173').replace(/\/$/, '')
      root = c.root
      outDir = resolve(c.root, c.build.outDir)
    },
    // order: 'pre' = قبل ما Vite يقرا الروابط اللي في الصفحة
    transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('__SITE_URL__', SITE) },
    async closeBundle() {
      if (!SITE) return
      try {
        // المنتجات من ملف البيانات الاحتياطية (نفس اللي في لوحة التحكم أول مرة)
        const code = readFileSync(resolve(root, 'src/data/defaults.js'), 'utf8')
        const { FALLBACK_PRODUCTS: products = [] } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
        const live = products.filter((p) => p.active !== false)
        const today = new Date().toISOString().slice(0, 10)
        const urls = [['/', '1.0'], ['/shop', '0.9'], ['/offers', '0.8'], ['/contact', '0.5'], ...live.map((p) => [`/p/${p.slug}`, p.category === 'fastening' ? '0.9' : '0.7'])]
        writeFileSync(resolve(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, pr]) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join('\n')}\n</urlset>\n`)
        writeFileSync(resolve(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /checkout\n\nSitemap: ${SITE}/sitemap.xml\n`)

        const base = readFileSync(resolve(outDir, 'index.html'), 'utf8')
        const page = (path, { title, desc, image = '/img/og.jpg', type = 'website', ld }) => {
          const url = SITE + path, img = new URL(image, SITE + '/').href
          let h = base
            .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
            .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`)
            .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
            .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
            .replace(/(<meta property="og:type" content=")[^"]*/, `$1${type}`)
            .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
            .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`)
            .replace(/(<meta property="og:image" content=")[^"]*/, `$1${img}`)
            .replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, '')
          if (ld) h = h.replace('</head>', `<script type="application/ld+json" id="ld-product">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`)
          const file = resolve(outDir, `.${path}/index.html`)
          mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, h)
        }
        page('/shop', { title: 'كل المنتجات | MASTER TOOLS', desc: 'كل منتجات ماستر تولز: مسدسات تثبيت وأطقم في شنطة ونظارات أمان وقطع غيار وإكسسوارات، بالأسعار. الدفع عند الاستلام.' })
        page('/offers', { title: 'العروض | MASTER TOOLS', desc: 'عروض ماستر تولز على مسدسات التثبيت والأطقم: السعر قبل وبعد الخصم والتوفير. الدفع عند الاستلام والشحن لكل المحافظات.' })
        page('/contact', { title: 'تواصل معانا | MASTER TOOLS', desc: 'تواصل مع ماستر تولز: اسأل عن الأسعار والمواصفات والتوصيل، أو ابعتلنا على واتساب.' })
        for (const p of live) {
          const url = `${SITE}/p/${p.slug}`
          page(`/p/${p.slug}`, {
            title: `${p.name_ar} | MASTER TOOLS`, desc: `${p.desc_ar} السعر: ${p.price} ج.م`.slice(0, 160), image: existsSync(resolve(root, `public/img/og/${p.slug}.jpg`)) ? `/img/og/${p.slug}.jpg` : p.images?.[0], type: 'product',
            ld: { '@context': 'https://schema.org', '@type': 'Product', name: p.name_ar, description: p.desc_ar, sku: p.slug, url, brand: { '@type': 'Brand', name: 'MASTER TOOLS' },
              image: (p.images || []).map((s) => new URL(s, SITE + '/').href),
              offers: { '@type': 'Offer', url, priceCurrency: 'EGP', price: p.price, itemCondition: 'https://schema.org/NewCondition', availability: p.stock == null || p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } },
          })
        }
        console.log(`\n[mt-seo] ${SITE} — sitemap + ${live.length + 2} صفحة جاهزة للمشاركة`)
      } catch (e) { console.warn('[mt-seo] skipped:', e.message) }
    },
  }
}

