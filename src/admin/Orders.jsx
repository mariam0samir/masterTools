import { useEffect, useMemo, useState } from 'react'
import { Icon, Pill, STATUS, money, ago, fullDate, fold, Pager, usePaged, Search, Empty, SureButton } from './ui'

const FLOW = ['new', 'confirmed', 'shipped', 'delivered']
const wa = (p) => `https://wa.me/2${String(p).replace(/^\+?2/, '')}`

export function OrderDrawer({ o, products, onClose, onStatus, onDelete }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [onClose])
  const img = (i) => products.find((p) => p.slug === i.slug || p.id === i.id)?.images?.[0]
  const qty = o.items.reduce((a, i) => a + (+i.qty || 0), 0)
  return (
    <div className="a-drawer-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="a-drawer" role="dialog" aria-modal="true" aria-label={`طلب ${o.order_number}`}>
        <header>
          <div><h2>طلب رقم {o.order_number}</h2><p className="muted">{fullDate(o.created_at)}</p></div>
          <button className="a-icon-btn" onClick={onClose} aria-label="قفل"><Icon n="close" /></button>
        </header>
        {o.needs_review && <p className="a-note">الطلب ده محتاج مراجعة: فيه منتج مش لاقيه في المنتجات أو المخزون كان خلصان. اتأكدي من السعر والكمية مع العميل.</p>}
        <section>
          <h3>الحالة</h3>
          <div className="a-steps">
            {FLOW.map((s) => <button key={s} className={o.status === s ? 'on' : FLOW.indexOf(s) < FLOW.indexOf(o.status) ? 'done' : ''} onClick={() => onStatus(o, s)}>{STATUS[s]}</button>)}
          </div>
          {o.status !== 'cancelled'
            ? <button className="a-link danger" onClick={() => onStatus(o, 'cancelled')}>إلغاء الطلب</button>
            : <p className="muted">الطلب ده ملغي. <button className="a-link" onClick={() => onStatus(o, 'new')}>رجّعيه جديد</button></p>}
        </section>
        <section>
          <h3>العميل</h3>
          <p className="a-big">{o.name}</p>
          <p dir="ltr" className="a-phone">{o.phone}</p>
          <div className="a-row">
            <a className="a-btn" href={`tel:${o.phone}`}><Icon n="phone" s={17} />اتصال</a>
            <a className="a-btn" href={wa(o.phone)} target="_blank" rel="noreferrer"><Icon n="wa" s={17} />واتساب</a>
          </div>
        </section>
        <section>
          <h3>العنوان</h3>
          <p>{o.governorate} — {o.city}</p>
          <p className="muted">{o.address}</p>
          {o.notes && <p className="a-quote">{o.notes}</p>}
        </section>
        <section>
          <h3>المنتجات ({qty.toLocaleString('ar-EG')} قطعة)</h3>
          <ul className="a-items">
            {o.items.map((i, k) => (
              <li key={k}>
                <span className="a-thumb">{img(i) ? <img src={img(i)} alt="" /> : <Icon n="box" />}</span>
                <span><b>{i.name_ar || i.slug}</b>
                  {i.unverified && <small className="warn">مش في المنتجات</small>}
                  {i.low_stock && <small className="warn">المخزون كان خلصان</small>}
                  <small className="muted">{money(i.price)} × {(+i.qty).toLocaleString('ar-EG')}</small></span>
                <b>{money(i.price * i.qty)}</b>
              </li>))}
          </ul>
          <dl className="a-totals">
            <dt>المنتجات</dt><dd>{money(o.subtotal)}</dd>
            <dt>الشحن</dt><dd>{money(o.shipping)}</dd>
            <dt>الإجمالي</dt><dd>{money(o.total)}</dd>
          </dl>
          <p className="muted">الدفع عند الاستلام</p>
        </section>
        <footer><SureButton onYes={() => onDelete(o)}>حذف الطلب نهائي</SureButton></footer>
      </aside>
    </div>
  )
}

export default function Orders({ data, api, msg, focus, clearFocus }) {
  const { orders, products, setOrders } = data
  const [f, setF] = useState('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  useEffect(() => { if (focus) { setOpen(focus); clearFocus() } }, [focus, clearFocus])

  const counts = useMemo(() => { const c = { all: orders.length, review: 0 }; orders.forEach((o) => { c[o.status] = (c[o.status] || 0) + 1; if (o.needs_review && o.status === 'new') c.review++ }); return c }, [orders])
  const list = useMemo(() => {
    const k = fold(q.trim())
    return orders.filter((o) => (f === 'all' || (f === 'review' ? o.needs_review && o.status === 'new' : o.status === f))
      && (!k || fold(`${o.order_number} ${o.name} ${o.phone} ${o.governorate} ${o.city} ${o.items.map((i) => i.name_ar).join(' ')}`).includes(k)))
  }, [orders, f, q])
  const pg = usePaged(list, 15, [f, q])

  const setStatus = async (o, s) => {
    if (o.status === s) return
    try {
      await api(`/rest/v1/orders?id=eq.${o.id}`, { method: 'PATCH', body: { status: s, needs_review: false }, headers: { Prefer: 'return=minimal' } })
      setOrders((r) => r.map((x) => (x.id === o.id ? { ...x, status: s, needs_review: false } : x)))
      setOpen((x) => x && x.id === o.id ? { ...x, status: s, needs_review: false } : x)
      msg(`الطلب ${o.order_number} بقى «${STATUS[s]}».`, true)
    } catch (e) { msg(e.message) }
  }
  const del = async (o) => {
    try { await api(`/rest/v1/orders?id=eq.${o.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }); setOrders((r) => r.filter((x) => x.id !== o.id)); setOpen(null); msg('اتحذف الطلب.', true) } catch (e) { msg(e.message) }
  }

  const tabs = [['all', 'الكل'], ['new', 'جديد'], ['confirmed', 'متأكد'], ['shipped', 'اتشحن'], ['delivered', 'اتسلّم'], ['cancelled', 'ملغي']]
  return (
    <>
      <div className="a-toolbar">
        <div className="a-tabs" role="tablist">
          {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)}>{l}<span>{(counts[k] || 0).toLocaleString('ar-EG')}</span></button>)}
          {counts.review > 0 && <button role="tab" aria-selected={f === 'review'} className="warn" onClick={() => setF('review')}>محتاج مراجعة<span>{counts.review.toLocaleString('ar-EG')}</span></button>}
        </div>
        <Search value={q} set={setQ} placeholder="دوّري بالاسم أو الموبايل أو رقم الطلب" />
      </div>
      {!orders.length ? <Empty icon="orders" title="مفيش طلبات لسه">أول ما عميل يأكد طلب من الموقع هيظهر هنا.</Empty>
        : !list.length ? <Empty icon="search" title="مفيش طلبات بالشكل ده">جربي كلمة تانية أو اختاري «الكل».</Empty> : (
        <div className="a-card flush">
          <table className="a-table">
            <thead><tr><th>رقم</th><th>العميل</th><th className="hide-s">المكان</th><th className="hide-s">المنتجات</th><th>الإجمالي</th><th>الحالة</th><th className="hide-s">الوقت</th></tr></thead>
            <tbody>{pg.rows.map((o) => (
              <tr key={o.id} className={`click${o.status === 'new' ? ' fresh' : ''}`} tabIndex={0} onClick={() => setOpen(o)} onKeyDown={(e) => e.key === 'Enter' && setOpen(o)}>
                <td><b>{o.order_number}</b>{o.needs_review && <span className="a-dot warn" title="محتاج مراجعة" />}</td>
                <td><b>{o.name}</b><small dir="ltr">{o.phone}</small></td>
                <td className="hide-s">{o.governorate}<small>{o.city}</small></td>
                <td className="hide-s a-clip">{o.items.map((i) => `${i.name_ar || i.slug} × ${i.qty}`).join('، ')}</td>
                <td><b>{money(o.total)}</b></td>
                <td><Pill s={o.status} /></td>
                <td className="hide-s muted" title={fullDate(o.created_at)}>{ago(o.created_at)}</td>
              </tr>))}</tbody>
          </table>
          <Pager {...pg} set={pg.setPage} total={list.length} label="طلب" />
        </div>)}
      {open && <OrderDrawer o={open} products={products} onClose={() => setOpen(null)} onStatus={setStatus} onDelete={del} />}
    </>
  )
}
