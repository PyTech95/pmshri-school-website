import { api } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { Loader, useLoad } from '../lib/site.jsx'
import { PageHead, Paragraphs } from '../components/Layout.jsx'

export default function Facilities() {
  const { t, tx } = useLang()
  const state = useLoad(() => api.get('/public/facilities'))

  return (
    <>
      <PageHead title={t('ourFacilities')} lead={t('facilitiesLead')} />
      <section className="band">
        <div className="wrap">
          <Loader state={state}>
            {(items) =>
              items.length === 0 ? (
                <p className="status">{t('nothingYet')}</p>
              ) : (
                <ul className="facility-rows">
                  {items.map((f) => (
                    <li key={f.id}>
                      {f.image && <img className="frame" src={f.image} alt="" loading="lazy" />}
                      <div>
                        <h2>{tx(f, 'title')}</h2>
                        <Paragraphs text={tx(f, 'description')} />
                      </div>
                    </li>
                  ))}
                </ul>
              )
            }
          </Loader>
        </div>
      </section>
    </>
  )
}
