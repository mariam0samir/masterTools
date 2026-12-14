// مؤشر الماوس الأحمر: نقطة + دايرة بتتبعها، وبتكتب «شوف» فوق المنتجات و«اسحب» فوق السلايدرات.
// بيشتغل على الكمبيوتر بس (مش اللمس)، ومش بيشتغل لو الجهاز مفعّل تقليل الحركة.
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../lib/i18n'

export default function Cursor() {
  const { ar } = useLang()
  const dot = useRef(null), ring = useRef(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const ok = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!ok) return
    setOn(true); document.documentElement.classList.add('has-cursor')
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, raf = 0
    const view = ar ? 'شوف' : 'View', drag = ar ? 'اسحب' : 'Drag', addL = ar ? 'أضف' : 'Add'
    const move = (e) => {
      x = e.clientX; y = e.clientY
      const t = e.target
      const r = ring.current; if (!r || !t?.closest) return
      let mode = '', label = ''
      // زراير الإضافة جوه الكارت: «أضف» — وأي زرار تاني: شكل الزرار العادي — وباقي الكارت: «شوف»
      if (t.closest('.ec-go, .es-card-add, .dl-buy, [data-cursor="add"]')) { mode = 'label'; label = addL }
      else if (t.closest('.es-card button, .pcard button')) mode = 'link'
      else if (t.closest('.es-card, .pcard, .gal-item, [data-cursor="view"]')) { mode = 'label'; label = view }
      else if (t.closest('.es-rail, .show-track')) { mode = 'label'; label = drag }
      else if (t.closest('a, button, label, summary, [role="button"]')) mode = 'link'
      else if (t.closest('input, textarea, select')) mode = 'hide'
      r.dataset.mode = mode; r.textContent = label
      dot.current.dataset.mode = mode
    }
    const tick = () => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18
      if (dot.current) dot.current.style.transform = `translate3d(${x}px,${y}px,0)`
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px,${ry}px,0)`
      raf = requestAnimationFrame(tick)
    }
    const down = () => ring.current?.classList.add('down'), up = () => ring.current?.classList.remove('down')
    const out = () => { if (ring.current) ring.current.style.opacity = '0'; if (dot.current) dot.current.style.opacity = '0' }
    const over = () => { if (ring.current) ring.current.style.opacity = ''; if (dot.current) dot.current.style.opacity = '' }
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down); addEventListener('pointerup', up)
    document.addEventListener('mouseleave', out); document.addEventListener('mouseenter', over)
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up)
      document.removeEventListener('mouseleave', out); document.removeEventListener('mouseenter', over)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [ar])
  if (!on) return null
  return <><div className="cur-dot" ref={dot} aria-hidden="true" /><div className="cur-ring" ref={ring} aria-hidden="true" /></>
}
