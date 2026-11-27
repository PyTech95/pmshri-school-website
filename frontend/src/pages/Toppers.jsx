import { api } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { Loader, useLoad } from '../lib/site.jsx'
import { PageHead } from '../components/Layout.jsx'
import { TopperList } from './Home.jsx'

export default function Toppers() {
  const { t } = useLang()
  const state = useLoad(() => api.get('/public/toppers'))

  return (
    <>
      <PageHead title={t('toppers')} lead={t('toppersLead')} />
      <section className="band">
        <div className="wrap">
          <Loader state={state}>
            {(items) => {
              if (items.length === 0) return <p className="status">{t('noToppers')}</p>
              const years = [...new Set(items.map((s) => s.year))]
              return years.map((year) => (
                <div key={year} className="yeargroup">
                  <div className="sec-head"><h2>{year}</h2></div>
                  <TopperList items={items.filter((s) => s.year === year)} />
                </div>
              ))
            }}
          </Loader>
        </div>
      </section>
    </>
  )
}
