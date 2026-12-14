import { useEffect, useMemo, useState } from 'react'
import { Icon, ago, fullDate, fold, Pager, usePaged, Search, Empty, SureButton } from './ui'

// «[السعر] النص» ← موضوع + نص، والإيميل لو مكتوب في آخر سطر
export function parseMsg(m) {
  let t = String(m.message || '').trim(), topic = '', email = ''
  const mm = t.match(/^\[([^\]]{1,40})\]\s*/)
  if (mm) { topic = mm[1]; t = t.slice(mm[0].length) }
  const last = t.split('\n').pop().trim()
  if (/^\S+@\S+\.\S+$/.test(last)) { email = last; t = t.slice(0, t.lastIndexOf(last)).trim() }
  return { topic, email, body: t }
}

export default function Messages({ data, api, msg }) {
  const { messages, setMessages } = data
  const [f, setF] = useState('all')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)

  const unread = messages.filter((m) => !m.is_read).length
  const list = useMemo(() => {
    const k = fold(q.trim())
    return messages.filter((m) => (f === 'all' || (f === 'unread' ? !m.is_read : m.is_read)) && (!k || fold(`${m.name} ${m.phone} ${m.message}`).includes(k)))
  }, [messages, f, q])
  const pg = usePaged(list, 20, [f, q])
  const cur = messages.find((m) => m.id === sel)

  const mark = async (m, v) => {
    try { await api(`/rest/v1/messages?id=eq.${m.id}`, { method: 'PATCH', body: { is_read: v }, headers: { Prefer: 'return=minimal' } }); setMessages((r) => r.map((x) => (x.id === m.id ? { ...x, is_read: v } : x))) } catch (e) { msg(e.message) }
  }
  // أول ما تفتحيها بتتعلّم مقروءة
  useEffect(() => { if (cur && !cur.is_read) mark(cur, true) }, [sel]) // eslint-disable-line react-hooks/exhaustive-deps
  const del = async (m) => {
    try { await api(`/rest/v1/messages?id=eq.${m.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); setMessages((r) => r.filter((x) => x.id !== m.id)); setSel(null); msg('اتحذفت الرسالة.', true) } catch (e) { msg(e.message) }
  }

  if (!messages.length) return <Empty icon="messages" title="مفيش رسايل لسه">الرسايل اللي بتتبعت من صفحة «تواصل معانا» بتظهر هنا.</Empty>
  const p = cur && parseMsg(cur)
  return (
    <>
      <div className="a-toolbar">
        <div className="a-tabs" role="tablist">
          {[['all', 'الكل', messages.length], ['unread', 'مش مقروءة', unread], ['read', 'مقروءة', messages.length - unread]].map(([k, l, n]) => (
            <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)}>{l}<span>{n.toLocaleString('ar-EG')}</span></button>))}
        </div>
        <Search value={q} set={setQ} placeholder="دوّري بالاسم أو الموبايل أو كلمة في الرسالة" />
      </div>
      <div className={`a-inbox${cur ? ' has-sel' : ''}`}>
        <div className="a-card flush a-mlist">
          {!list.length ? <Empty icon="search" title="مفيش رسايل بالشكل ده" /> : pg.rows.map((m) => {
            const x = parseMsg(m)
            return (
              <button key={m.id} className={`a-mrow${m.is_read ? '' : ' unread'}${sel === m.id ? ' on' : ''}`} onClick={() => setSel(m.id)}>
                <span className="a-av">{(m.name || '؟').trim()[0]}</span>
                <span className="a-mtxt">
                  <span className="a-mtop"><b>{m.name}</b><small title={fullDate(m.created_at)}>{ago(m.created_at)}</small></span>
                  <span className="a-mprev">{x.topic && <em>{x.topic}</em>}{x.body}</span>
                </span>
              </button>)
          })}
          <Pager {...pg} set={pg.setPage} total={list.length} label="رسالة" />
        </div>
        <div className="a-card a-mview">
          {!cur ? <Empty icon="messages" title="اختاري رسالة">هتظهر هنا كاملة مع أزرار الرد.</Empty> : (
            <>
              <header>
                <button className="a-icon-btn only-s" onClick={() => setSel(null)} aria-label="رجوع للرسايل"><Icon n="back" /></button>
                <span className="a-av lg">{(cur.name || '؟').trim()[0]}</span>
                <div><h2>{cur.name}</h2><p className="muted" dir="ltr">{cur.phone}</p></div>
              </header>
              <p className="muted">{fullDate(cur.created_at)}{p.topic && <> — الموضوع: <b>{p.topic}</b></>}</p>
              <p className="a-mbody">{p.body}</p>
              {p.email && <p>الإيميل: <a href={`mailto:${p.email}`} dir="ltr">{p.email}</a></p>}
              <div className="a-row">
                <a className="a-btn primary" href={`https://wa.me/2${cur.phone}`} target="_blank" rel="noreferrer"><Icon n="wa" s={17} />رد على واتساب</a>
                <a className="a-btn" href={`tel:${cur.phone}`}><Icon n="phone" s={17} />اتصال</a>
                <button className="a-btn" onClick={() => mark(cur, !cur.is_read)}>{cur.is_read ? 'علّميها مش مقروءة' : 'علّميها مقروءة'}</button>
                <SureButton onYes={() => del(cur)} />
              </div>
            </>)}
        </div>
      </div>
    </>
  )
}
