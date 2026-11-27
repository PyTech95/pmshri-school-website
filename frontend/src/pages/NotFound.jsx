import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n.jsx'
import { PageHead } from '../components/Layout.jsx'

export default function NotFound() {
  const { t } = useLang()
  return (
    <>
      <PageHead title={t('notFound')} lead={t('notFoundBody')} />
      <section className="band">
        <div className="wrap">
          <Link className="btn" to="/">{t('goHome')}</Link>
        </div>
      </section>
    </>
  )
}
