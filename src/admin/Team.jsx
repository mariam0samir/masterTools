// «الفريق»: مين يقدر يدخل لوحة التحكم — إضافة وشيل من غير ما تفتحي Supabase
// بيستخدم الدوال اللي في supabase/team.sql
import { useCallback, useEffect, useState } from 'react'
import { Icon, fullDate } from './ui'

export default function Team({ api, msg }) {
  const [list, setList] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)
  const [me, setMe] = useState('')

  const load = useCallback(() => {
    api('/rest/v1/rpc/team_list', { method: 'POST', body: {} })
      .then((d) => { setList(d || []); setErr('') })
      .catch((e) => setErr(/team_list|function|schema cache/i.test(e.message) ? 'setup' : e.message))
  }, [api])
  useEffect(() => { load(); try { setMe(JSON.parse(localStorage.getItem('mt-admin-session') || '{}').email || '') } catch { /* */ } }, [load])

  const add = async (e) => {
    e.preventDefault()
    const f = e.target, email = f.email.value.trim(), password = f.pw.value
    setBusy(true)
    try {
      const r = await api('/rest/v1/rpc/team_add', { method: 'POST', body: { p_email: email, p_password: password } })
      msg(r === 'created' ? `اتعمل حساب لـ ${email} واتضاف للفريق — يقدر يدخل دلوقتي بالإيميل وكلمة السر دي.` : `${email} اتضاف للفريق — يدخل بحسابه اللي عنده.`, true)
      f.reset(); load()
    } catch (ex) { msg(ex.message) } finally { setBusy(false) }
  }
  const remove = async (u) => {
    if (!confirm(`تشيلي ${u.email} من الفريق؟ مش هيقدر يدخل لوحة التحكم تاني.`)) return
    try { await api('/rest/v1/rpc/team_remove', { method: 'POST', body: { p_user: u.user_id } }); msg('اتشال من الفريق.', true); load() } catch (ex) { msg(ex.message) }
  }

  if (err === 'setup') return (
    <section className="a-card a-pad">
      <h2>محتاجة خطوة واحدة الأول</h2>
      <p className="muted">صفحة الفريق محتاجة تتفعّل مرة واحدة: افتحي Supabase ← SQL Editor ← الصقي ملف <code>supabase/team.sql</code> ← Run. بعدها ارجعي هنا.</p>
    </section>
  )

  return (
    <div className="a-team">
      <form className="a-card a-pad" onSubmit={add}>
        <h2>ضيفي حد للوحة التحكم</h2>
        <p className="muted">الشخص اللي هتضيفيه هيقدر يشوف الطلبات والرسايل ويعدّل المنتجات والموقع زيك بالظبط.</p>
        <div className="a-team-row">
          <div className="field"><label htmlFor="tm-em">الإيميل</label><input id="tm-em" name="email" type="email" required autoComplete="off" dir="ltr" /></div>
          <div className="field">
            <label htmlFor="tm-pw">كلمة السر <small className="muted">(لو معندوش حساب — 8 على الأقل)</small></label>
            <div className="a-team-pw">
              <input id="tm-pw" name="pw" type={show ? 'text' : 'password'} minLength="8" autoComplete="new-password" dir="ltr" />
              <button type="button" className="a-btn sm" onClick={() => setShow(!show)}>{show ? 'إخفاء' : 'إظهار'}</button>
            </div>
          </div>
        </div>
        <button className="a-btn primary" disabled={busy}><Icon n="plus" s={18} />{busy ? 'جاري الإضافة…' : 'إضافة للفريق'}</button>
        <p className="muted" style={{ marginTop: 10 }}>ابعتي له الإيميل وكلمة السر ولينك اللوحة: <span dir="ltr">{location.origin}/admin</span></p>
      </form>

      <section className="a-card a-pad">
        <h2>الفريق {list && <small className="muted">({list.length.toLocaleString('ar-EG')})</small>}</h2>
        {err && <p className="err">{err}</p>}
        {!list ? <p className="muted">جاري التحميل…</p> : (
          <ul className="a-team-list">
            {list.map((u) => (
              <li key={u.user_id}>
                <div>
                  <b dir="ltr">{u.email}</b>{u.email === me && <span className="a-pill st-confirmed">إنتي</span>}
                  <small className="muted">{u.last_sign_in_at ? `آخر دخول: ${fullDate(u.last_sign_in_at)}` : 'لسه مادخلش'}</small>
                </div>
                {u.email !== me && <button className="a-btn sm danger" onClick={() => remove(u)}><Icon n="trash" s={16} />شيل</button>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
