import { api } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { Loader, useLoad } from '../lib/site.jsx'
import { PageHead } from '../components/Layout.jsx'

export default function Teachers() {
  const { t, tx, lang } = useLang()
  const state = useLoad(() => api.get('/public/teachers'))
  const thisYear = new Date().getFullYear()

  return (
    <>
      <PageHead title={t('teachersTitle')} lead={t('teachersLead')} />
      <section className="band">
        <div className="wrap">
          <Loader state={state}>
            {(teachers) =>
              teachers.length === 0 ? (
                <p className="status">{t('nothingYet')}</p>
              ) : (
                <ul className="teachers">
                  {teachers.map((p) => {
                    const years = p.since_year ? thisYear - p.since_year : 0
                    return (
                      <li key={p.id}>
                        <img className="frame" src={p.photo || '/logo-192.webp'} alt="" loading="lazy" />
                        <div>
                          <h2>{tx(p, 'name')}</h2>
                          {p.designation && <p className="teachers__role">{tx(p, 'designation')}</p>}
                          <dl>
                            {p.subjects && (<><dt>{t('subject')}</dt><dd>{tx(p, 'subjects')}</dd></>)}
                            {p.qualification && (<><dt>{t('qualification')}</dt><dd>{tx(p, 'qualification')}</dd></>)}
                          </dl>
                          {p.since_year && (
                            <p className="teachers__since">
                              {lang === 'hi' ? `${p.since_year} ${t('since')}` : `${t('since')} ${p.since_year}`}
                              {years > 0 && ` (${years} ${t('years')})`}
                            </p>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )
            }
          </Loader>
        </div>
      </section>
    </>
  )
}
