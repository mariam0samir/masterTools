import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'

// ═══════ SEO وقت الـ build ═══════
// رابط الموقع: من VITE_SITE_URL في .env أو Vercel، ولو مش موجود بياخد الدومين الأساسي اللي Vercel بيديه تلقائي.
// بيعمل:
//  • sitemap.xml (بالصور) + robots.txt
//  • نسخة HTML جاهزة لكل صفحة (الرئيسية، المتجر، العروض، تواصل معنا، وكل منتج):
//    العنوان والوصف والصورة + كلام الصفحة الحقيقي (عنوان، وصف، أسعار، لينكات) جوه الصفحة نفسها
//    عشان جوجل وفيسبوك وواتساب يقروها من غير ما يشغّلوا JavaScript — React بيشيلها ويرسم الصفحة العادية
//  • بيانات منظمة (JSON-LD): Organization / WebSite / Product / BreadcrumbList / ItemList / FAQPage
// المنتجات والإعدادات بتتجاب من Supabase وقت الـ build (اللي ضفتيه من لوحة التحكم)، ولو مش متاح بياخد الاحتياطي.
// كلام SEO اللي بيتكتب في لوحة التحكم ← «SEO وجوجل» بيتحط هنا كمان.
const SB_URL = 'https://uoliteimashwdpxalmbt.supabase.co'
const SB_KEY = 'sb_publishable_2KDn40HsImyfGeqG21ocOA_u0c3spma' // publishable بس (عام)

export default function seo(env = {}) {
  let SITE = ''
  let outDir = 'dist'
  let root = process.cwd()
  const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const ldTag = (ld) => `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
  const get = async (path) => {
    const url = (env.VITE_SUPABASE_URL || SB_URL) + path
    const r = await fetch(url, { headers: { apikey: env.VITE_SUPABASE_KEY || SB_KEY }, signal: AbortSignal.timeout(8000) })
    if (!r.ok) throw new Error(`${r.status}`)
    return r.json()
  }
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
        const code = readFileSync(resolve(root, 'src/data/defaults.js'), 'utf8')
        const D = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
        let products = D.FALLBACK_PRODUCTS || []
        let S = {}
        try {
          const rows = await get('/rest/v1/products?select=*&active=eq.true&order=sort.asc,created_at.asc')
          if (Array.isArray(rows) && rows.length) products = rows
          const st = await get('/rest/v1/settings?select=key,value&key=in.(seo,contact,deals,shipping_fee)')
          S = Object.fromEntries((st || []).map((r) => [r.key, r.value]))
          console.log(`[mt-seo] ${products.length} منتج من Supabase`)
        } catch (e) { console.warn('[mt-seo] Supabase مش متاح وقت الـ build — هستخدم المنتجات الاحتياطية:', e.message) }
        const live = products.filter((p) => p.active !== false && p.slug)
        const seoCfg = S.seo || {}
        const pageSeo = (path) => seoCfg.pages?.[path] || {}
        const prodSeo = (slug) => seoCfg.products?.[slug] || {}
        const abs = (u) => (u ? new URL(u, SITE + '/').href : '')
        const money = (n) => `${Number(n || 0).toLocaleString('en')} ج.م`
        const CAT = { fastening: 'مسدسات تثبيت', kits: 'أطقم', accessories: 'إكسسوارات', parts: 'قطع غيار' }
        const today = new Date().toISOString().slice(0, 10)

        // ── sitemap بالصور ──
        const urls = [['/', '1.0', ['/img/og.jpg']], ['/shop', '0.9', []], ['/offers', '0.8', []], ['/contact', '0.5', []],
          ...live.map((p) => [`/p/${p.slug}`, p.category === 'fastening' ? '0.9' : '0.7', (p.images || []).slice(0, 5)])]
        writeFileSync(resolve(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(([u, pr, imgs]) =>
          `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><priority>${pr}</priority>${imgs.map((i) => `<image:image><image:loc>${esc(abs(i))}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`)
        writeFileSync(resolve(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /checkout\n\nSitemap: ${SITE}/sitemap.xml\n`)

        // ── بيانات الشركة: Organization + روابط السوشيال من لوحة التحكم ──
        const c = S.contact || {}
        const sameAs = ['facebook', 'instagram', 'tiktok', 'youtube'].map((k) => c[k]).filter((u) => /^https?:\/\//.test(u || ''))
        const org = { '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE}/#org`, name: 'MASTER TOOLS', alternateName: 'ماستر تولز', url: `${SITE}/`, logo: `${SITE}/img/logo-512.webp`, slogan: 'Precision & Power',
          ...(sameAs.length ? { sameAs } : {}), ...(c.email ? { email: c.email } : {}),
          contactPoint: { '@type': 'ContactPoint', telephone: '+20-102-874-7266', contactType: 'customer service', areaServed: 'EG', availableLanguage: ['Arabic', 'English'] } }
        const site = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'MASTER TOOLS', alternateName: 'ماستر تولز', url: `${SITE}/`, inLanguage: ['ar', 'en'], publisher: { '@id': `${SITE}/#org` },
          potentialAction: { '@type': 'SearchAction', target: `${SITE}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' } }
        const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) })
        const itemList = (list) => ({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/p/${p.slug}`, name: p.name_ar })) })

        // ── كلام الصفحة اللي بيتحط جوه #root (جوجل بيقراه فورًا) ──
        const nav = `<nav aria-label="روابط"><a href="/">الرئيسية</a> · <a href="/shop">كل المنتجات</a> · <a href="/offers">العروض</a> · <a href="/contact">تواصل معنا</a></nav>`
        const card = (p) => `<li><a href="/p/${esc(p.slug)}">${p.images?.[0] ? `<img src="${esc(p.images[0])}" alt="${esc(p.name_ar)}" width="300" height="300" loading="lazy">` : ''}<strong>${esc(p.name_ar)}</strong></a> — ${money(p.price)}${p.old_price > p.price ? ` <del>${money(p.old_price)}</del>` : ''}</li>`
        const body = (inner) => `<div class="seo-pre" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap">${nav}${inner}<p>الدفع عند الاستلام والشحن لكل محافظات مصر. واتساب: 01028747266</p></div>`

        const base = readFileSync(resolve(outDir, 'index.html'), 'utf8')
        const page = (path, { title, desc, image = '/img/og.jpg', imageAlt = title, type = 'website', lds = [], html = '' }) => {
          const url = SITE + (path === '/' ? '/' : path), img = abs(image)
          let h = base
            .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
            .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`)
            .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
            .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
            .replace(/(<meta property="og:type" content=")[^"]*/, `$1${type}`)
            .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
            .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`)
            .replace(/(<meta property="og:image" content=")[^"]*/, `$1${img}`)
            .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
          if (image !== '/img/og.jpg') h = h.replace(/\s*<meta property="og:image:(width|height)"[^>]*>/g, '')
          h = h.replace('<meta name="twitter:card" content="summary_large_image" />', `<meta name="twitter:card" content="summary_large_image" />\n    <meta name="twitter:title" content="${esc(title)}" />\n    <meta name="twitter:description" content="${esc(desc)}" />\n    <meta name="twitter:image" content="${img}" />\n    <meta property="og:image:alt" content="${esc(imageAlt)}" />`)
          h = h.replace('</head>', `${[org, site, ...lds].map(ldTag).join('\n')}\n</head>`)
          if (html) h = h.replace('<div id="root"></div>', `<div id="root">${html}</div>`)
          const file = path === '/' ? resolve(outDir, 'index.html') : resolve(outDir, `.${path}/index.html`)
          mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, h)
        }
        const T = (path, title, desc) => ({ title: pageSeo(path).title || title, desc: (pageSeo(path).desc || desc).slice(0, 170) })

        const sale = live.filter((p) => p.old_price > p.price)
        const featured = live.filter((p) => p.category === 'fastening' || p.category === 'kits')

        // الرئيسية
        {
          const t = T('/', 'ماستر تولز | مسدسات تثبيت وأطقم — الدفع عند الاستلام', 'متجر ماستر تولز الرسمي: مسدسات تثبيت معدن بشنطة وطقم إصلاح ونظارة أمان، وإكسسوارات وقطع غيار. الدفع عند الاستلام والشحن لكل محافظات مصر.')
          page('/', { ...t, lds: [itemList(live)], html: body(`<h1>ماستر تولز — مسدسات تثبيت وأطقم في شنطة</h1><p>${esc(t.desc)}</p><h2>منتجاتنا</h2><ul>${featured.concat(live.filter((p) => !featured.includes(p))).map(card).join('')}</ul>`) })
        }
        // المتجر
        {
          const t = T('/shop', 'كل المنتجات | MASTER TOOLS', 'كل منتجات ماستر تولز: مسدسات تثبيت وأطقم في شنطة ونظارات أمان وقطع غيار وإكسسوارات، بالأسعار. الدفع عند الاستلام.')
          const byCat = Object.entries(CAT).map(([k, n]) => [n, live.filter((p) => p.category === k)]).filter(([, l]) => l.length)
          page('/shop', { ...t, lds: [itemList(live), crumbs([['الرئيسية', '/'], ['كل المنتجات', '/shop']])],
            html: body(`<h1>كل المنتجات</h1><p>${esc(t.desc)}</p>${byCat.map(([n, l]) => `<h2>${esc(n)}</h2><ul>${l.map(card).join('')}</ul>`).join('')}`) })
        }
        // العروض
        {
          const t = T('/offers', 'العروض | MASTER TOOLS', 'عروض ماستر تولز على مسدسات التثبيت والأطقم: السعر قبل وبعد الخصم والتوفير. الدفع عند الاستلام والشحن لكل المحافظات.')
          const deals = (S.deals?.items?.length ? S.deals.items.map((d) => live.find((p) => p.slug === d.slug)).filter(Boolean) : sale)
          page('/offers', { ...t, lds: [itemList(deals), crumbs([['الرئيسية', '/'], ['العروض', '/offers']])],
            html: body(`<h1>عروض ماستر تولز</h1><p>${esc(t.desc)}</p><ul>${deals.map(card).join('')}</ul>`) })
        }
        // تواصل معنا
        {
          const t = T('/contact', 'تواصل معانا | MASTER TOOLS', 'تواصل مع ماستر تولز: اسأل عن الأسعار والمواصفات والتوصيل، أو ابعتلنا على واتساب.')
          page('/contact', { ...t, lds: [crumbs([['الرئيسية', '/'], ['تواصل معنا', '/contact']])],
            html: body(`<h1>تواصل معنا</h1><p>${esc(t.desc)}</p><p>واتساب واتصال: <a href="tel:+201028747266">01028747266</a>${c.email ? ` — إيميل: <a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}${c.address_ar ? ` — العنوان: ${esc(c.address_ar)}` : ''}</p>`) })
        }
        // المنتجات
        const ship = Number(S.shipping_fee || 0)
        const year = new Date().getFullYear() + 1
        for (const p of live) {
          const url = `${SITE}/p/${p.slug}`, ps = prodSeo(p.slug)
          const desc = (ps.desc || `${p.desc_ar || ''} السعر: ${money(p.price)}. الدفع عند الاستلام.`).slice(0, 170)
          const title = ps.title || `${p.name_ar} | MASTER TOOLS`
          const inStock = p.stock == null || p.stock > 0
          const specs = (p.specs || []).filter((s) => s.k_ar && s.v_ar)
          const product = { '@context': 'https://schema.org', '@type': 'Product', name: p.name_ar, alternateName: p.name_en || undefined, description: p.desc_ar, sku: p.slug, url,
            brand: { '@type': 'Brand', name: 'MASTER TOOLS' }, category: CAT[p.category] || p.category, image: (p.images || []).map(abs),
            ...(specs.length ? { additionalProperty: specs.map((s) => ({ '@type': 'PropertyValue', name: s.k_ar, value: s.v_ar })) } : {}),
            offers: { '@type': 'Offer', url, priceCurrency: 'EGP', price: p.price, priceValidUntil: `${year}-12-31`, itemCondition: 'https://schema.org/NewCondition',
              availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@id': `${SITE}/#org` },
              shippingDetails: { '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'EG' }, shippingRate: { '@type': 'MonetaryAmount', value: ship, currency: 'EGP' } } } }
          const related = live.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, 4)
          page(`/p/${p.slug}`, {
            title, desc, image: p.images?.[0], imageAlt: p.name_ar, type: 'product',
            lds: [product, crumbs([['الرئيسية', '/'], ['كل المنتجات', '/shop'], [p.name_ar, `/p/${p.slug}`]])],
            html: body(`<nav aria-label="مسار الصفحة"><a href="/">الرئيسية</a> / <a href="/shop">كل المنتجات</a> / ${esc(p.name_ar)}</nav><h1>${esc(p.name_ar)}</h1>
              ${(p.images || []).slice(0, 4).map((s, i) => `<img src="${esc(s)}" alt="${esc(p.name_ar)}${i ? ` — صورة ${i + 1}` : ''}" width="600" height="600" loading="${i ? 'lazy' : 'eager'}">`).join('')}
              <p><strong>${money(p.price)}</strong>${p.old_price > p.price ? ` بدل <del>${money(p.old_price)}</del>` : ''} — ${inStock ? 'متاح' : 'خلص مؤقتًا'}</p>
              <p>${esc(p.desc_ar || '')}</p>${specs.length ? `<h2>المواصفات</h2><ul>${specs.map((s) => `<li>${esc(s.k_ar)}: ${esc(s.v_ar)}</li>`).join('')}</ul>` : ''}
              ${related.length ? `<h2>منتجات شبهه</h2><ul>${related.map(card).join('')}</ul>` : ''}`),
          })
        }
        console.log(`\n[mt-seo] ${SITE} — sitemap + ${live.length + 4} صفحة جاهزة لجوجل والمشاركة`)
      } catch (e) { console.warn('[mt-seo] skipped:', e.message) }
    },
  }
}
