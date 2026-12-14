// «طَقّة واحدة»: مشهد مقطع جانبي احترافي بالمسدس الأحمر الحقيقي —
// لوح خشب على حيطة خرسانة، المسدس بيدخل ويضغط، «طَق»، والمسمار بيعدّي الخشب ويدخل الخرسانة، وبعدين علامات توضيحية.
// كله SVG + CSS، والصورة الوحيدة هي صورة المسدس اللي في الموقع أصلًا (+ خامتين صغيرين للخرسانة والخشب).
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { reducedMotion } from '../components/ui'
import { usePick1 } from '../lib/picks'
import '../styles/cartoon.css'

const TXT = {
  ar: { k: 'المسدس الأحمر', t: 'طَقّة واحدة.. ويتثبّت', p: 'حط الخشب على الحيطة، اضغط بالمسدس الأحمر، والمسمار يعدّي الخشب ويدخل الخرسانة ويمسكه مكانه.', b: 'شوف المسدس الأحمر', tak: 'طق', a1: 'راس المسمار على وش الخشب', a2: 'داخل في الخرسانة' },
  en: { k: 'The red tool', t: 'One tak. Fixed.', p: 'Hold the board to the wall, press with the red tool, and the nail goes through the wood into the concrete.', b: 'See the red tool', tak: 'TAK', a1: 'Nail head flush on the wood', a2: 'Driven into the concrete' },
}

export default function Cartoon() {
  const { lang } = useLang()
  const x = TXT[lang] || TXT.ar
  const ref = useRef(null)
  const [play, setPlay] = useState(false)
  useEffect(() => {
    const el = ref.current; if (!el || reducedMotion()) return
    const io = new IntersectionObserver(([e]) => setPlay(e.isIntersecting), { threshold: 0.3 })
    io.observe(el); return () => io.disconnect()
  }, [])
  // الموبايل بيهتز مع الضربة (أندرويد — والآيفون مش بيسمح بالاهتزاز من المواقع)
  // الضربة عند 30% من المشهد (8 ثواني) = 2.4 ثانية من أول كل لفّة
  useEffect(() => {
    const el = ref.current; const stage = el?.querySelector('.tk-stage')
    if (!play || !stage || typeof navigator === 'undefined' || !navigator.vibrate) return
    let t = 0
    const hit = () => { clearTimeout(t); t = setTimeout(() => { try { navigator.vibrate([70, 40, 30]) } catch { /* */ } }, 2400) }
    stage.addEventListener('animationstart', hit); stage.addEventListener('animationiteration', hit)
    return () => { clearTimeout(t); stage.removeEventListener('animationstart', hit); stage.removeEventListener('animationiteration', hit); try { navigator.vibrate(0) } catch { /* */ } }
  }, [play])
  const ar = lang === 'ar'
  const gun = usePick1('cartoon', 'fastening-tool-red')
  return (
    <section className="tk-sec" id="cartoon">
      <div className="es-wrap tk-in">
        <div className="tk-txt" data-reveal="right">
          <p className="tk-k">{x.k}</p>
          <h2>{x.t}</h2>
          <p className="tk-p">{x.p}</p>
          <Link to={`/p/${gun?.slug || 'fastening-tool-red'}`} className="es-btn">{gun && gun.slug !== 'fastening-tool-red' ? (ar ? 'شوف المنتج' : 'See the product') : x.b}</Link>
        </div>
        <div data-reveal="left"><div ref={ref} className={`tk${play ? ' play' : ''}`}>
          <svg viewBox="0 0 1000 625" role="img" aria-label={ar ? 'المسدس الأحمر بيثبّت لوح خشب في حيطة خرسانة بمسمار' : 'The red tool fixing a wooden board to a concrete wall with a nail'}>
            <defs>
              <radialGradient id="tk-bg" cx="62%" cy="18%" r="85%"><stop offset="0" stopColor="#2a2f3a" /><stop offset=".55" stopColor="#14171d" /><stop offset="1" stopColor="#0b0d11" /></radialGradient>
              <pattern id="tk-con" patternUnits="userSpaceOnUse" width="360" height="625"><image href="/img/concrete.webp" width="360" height="625" preserveAspectRatio="xMidYMid slice" /></pattern>
              <pattern id="tk-wood" patternUnits="userSpaceOnUse" width="44" height="480" x="300" y="72"><image href="/img/wood.webp" width="44" height="480" preserveAspectRatio="none" /></pattern>
              <linearGradient id="tk-wallshade" x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset=".85" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#fff" stopOpacity=".08" /></linearGradient>
              <linearGradient id="tk-top" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".10" /><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></linearGradient>
              <linearGradient id="tk-steel" y1="0" y2="1"><stop offset="0" stopColor="#eef1f5" /><stop offset=".45" stopColor="#a9b1bd" /><stop offset="1" stopColor="#5d6470" /></linearGradient>
              <radialGradient id="tk-flash"><stop offset="0" stopColor="#fff" /><stop offset=".25" stopColor="#ffe9a8" /><stop offset=".6" stopColor="#ff9d3d" stopOpacity=".55" /><stop offset="1" stopColor="#ff6a00" stopOpacity="0" /></radialGradient>
              <filter id="tk-soft" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="10" /></filter>
            </defs>

            <rect width="1000" height="625" fill="url(#tk-bg)" />
            <text className="tk-word" x="700" y="250" textAnchor="middle">{x.tak}</text>

            <g className="tk-stage">
              {/* الحيطة (مقطع خرسانة) */}
              <rect width="300" height="625" fill="url(#tk-con)" />
              <rect width="300" height="625" fill="url(#tk-wallshade)" />
              <rect width="300" height="625" fill="url(#tk-top)" />
              <rect x="297" width="3" height="625" fill="#fff" opacity=".12" />

              {/* الشرخ الصغير حوالين سن المسمار */}
              <g className="tk-crack" fill="none" stroke="#1b1d21" strokeWidth="2" strokeLinecap="round">
                <path d="M214 312 l-22 -16 l-14 -4 l-12 -14" /><path d="M214 312 l-26 8 l-10 14" /><path d="M214 312 l-18 -2 l-16 6" /><path d="M222 318 l-6 22 l-12 10" />
              </g>

              {/* لوح الخشب */}
              <g className="tk-board">
                <rect x="318" y="86" width="44" height="480" fill="#000" opacity=".35" filter="url(#tk-soft)" />
                <rect x="300" y="72" width="44" height="480" fill="url(#tk-wood)" />
                <rect x="300" y="72" width="44" height="480" fill="url(#tk-top)" />
                <rect x="340" y="72" width="4" height="480" fill="#000" opacity=".25" />
                <rect x="300" y="72" width="2" height="480" fill="#000" opacity=".35" />
              </g>

              {/* المسمار */}
              <g className="tk-nail">
                <path d="M200 312 L214 306.5 L214 317.5 Z" fill="#8e96a2" />
                <rect x="213" y="306.5" width="131" height="11" fill="url(#tk-steel)" />
                <rect x="342" y="292" width="9" height="40" rx="2.5" fill="url(#tk-steel)" />
                <rect x="342" y="292" width="2" height="40" fill="#fff" opacity=".6" />
              </g>

              {/* الوميض والتراب */}
              <circle className="tk-flash" cx="346" cy="312" r="70" fill="url(#tk-flash)" />
              <g className="tk-dust">{[[1, -1.1], [1.3, -.4], [1.4, .3], [1, 1], [.7, -1.5], [.6, 1.5], [1.6, -.9], [1.5, 1.1]].map(([a, b], i) => <circle key={i} cx="350" cy="312" r={2 + (i % 3)} fill="#cfc8bd" style={{ '--dx': `${a * 60}px`, '--dy': `${b * 46}px` }} />)}</g>

              {/* المسدس الأحمر الحقيقي */}
              <g className="tk-gun">
                <ellipse cx="640" cy="470" rx="250" ry="16" fill="#000" opacity=".45" filter="url(#tk-soft)" />
                <image href="/img/red-dark.webp" x="344" y="253" width="600" height="199.5" />
              </g>

              {/* علامات توضيحية */}
              <g className="tk-notes">
                <g className="tk-note n1">
                  <circle cx="351" cy="300" r="5" fill="#f42c37" />
                  <path className="tk-line" d="M351 300 L420 200 L560 200" fill="none" stroke="#fff" strokeWidth="1.6" />
                  <text x={ar ? 560 : 430} y="184" textAnchor={ar ? 'end' : 'start'} className="tk-label">{x.a1}</text>
                </g>
                <g className="tk-note n2">
                  <circle cx="250" cy="312" r="5" fill="#f42c37" />
                  <path className="tk-line" d="M250 312 L200 430 L30 430" fill="none" stroke="#fff" strokeWidth="1.6" />
                  <text x={ar ? 196 : 34} y="416" textAnchor={ar ? 'end' : 'start'} className="tk-label">{x.a2}</text>
                </g>
              </g>
            </g>
          </svg>
        </div></div>
      </div>
    </section>
  )
}
