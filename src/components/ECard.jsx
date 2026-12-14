// كارت المنتج (شكل «خلفية بلون المنتج») — مستخدم في الهوم وصفحة كل المنتجات و«ممكن يعجبك كمان»
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useCart } from '../lib/store'
import { flyToCart } from './ui'
import { T } from '../lib/i18n'

// لون كل منتج — بيستخدمه شكل «خلفية بلون المنتج» والأشكال التانية
const TONE = [['yellow', '#f5c400'], ['red', '#e3262f'], ['orange', '#f57c00'], ['glasses', '#2563eb']]
const toneOf = (slug = '') => (TONE.find(([k]) => slug.includes(k)) || [, '#9ca3af'])[1]
const CAT_KEY = { accessories: 'cat.parts' }

export default function ECard({ p, i = 0 }) {
  const { t, tx, money, lang } = useLang()
  const { add } = useCart()
  const [done, setDone] = useState(false)
  const out = p.stock != null && p.stock <= 0
  const off = p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0
  const src0 = p.images?.[0] || ''
  const cut = /-1200\.webp$/.test(src0)
  const flat = /-cut\.webp$/.test(src0)
  const buy = (e) => { e.preventDefault(); e.stopPropagation(); add(p); setDone(true); setTimeout(() => setDone(false), 1400); flyToCart(e.currentTarget.closest('.es-card')?.querySelector('img')) }
  return (
    <Link to={`/p/${p.slug}`} className="es-card" data-reveal style={{ '--i': i % 4, '--tone': toneOf(p.slug) }}>
      <div className="es-card-img">
        <img src={p.images?.[0]} alt={tx(p, 'name')} loading="lazy" decoding="async" className={cut ? 'cut' : flat ? 'flat' : 'photo'} />
        {off > 0 && <em dir="ltr">-{off}%</em>}
        {p.badge === 'new' && <i className="ec-new">{T('card.x1')}</i>}
        {!out && <button type="button" className="es-card-add" onClick={buy}>{done ? t('added') : t('addToCart')}</button>}
      </div>
      <div className="ec-body">
        <small className="ec-cat">{t(CAT_KEY[p.category] || `cat.${p.category}`)}</small>
        <b>{tx(p, 'name')}</b>
        <span className="es-card-price">{money(p.price)}{off > 0 && <del>{money(p.old_price)}</del>}</span>
        {!out && (
          <button type="button" className={`ec-go ${done ? 'ok' : ''}`} onClick={buy} aria-label={t('addToCart')}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{done ? <path d="M5 12l5 5 9-10" /> : <path d="M12 5v14M5 12h14" />}</svg>
          </button>
        )}
      </div>
    </Link>
  )
}
