import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useTitle } from '../components/ui'

export default function NotFound() {
  const { t } = useLang()
  useTitle('404 | MASTER TOOLS', { noindex: true })
  return (
    <div className="done wrap"><div className="done-card">
      <img className="done-mark" src="/img/logo-160.webp" alt="" />
      <h1>404</h1>
      <p className="muted">الصفحة دي مش موجودة — This page doesn’t exist.</p>
      <Link className="btn btn-dark" to="/shop">{t('shopNow')}</Link>
    </div></div>
  )
}
