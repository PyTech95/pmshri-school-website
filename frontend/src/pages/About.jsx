import { useLang } from '../lib/i18n.jsx'
import { useSite } from '../lib/site.jsx'
import { PageHead, Paragraphs } from '../components/Layout.jsx'

export default function About() {
  const { t, tx, pick } = useLang()
  const { site } = useSite()
  if (!site) return <p className="status">{t('loading')}</p>

  return (
    <>
      <PageHead title={t('aboutTitle')} lead={`${pick(site, 'name')}, ${pick(site, 'place')}`} />
      <section className="band">
        <div className="wrap about-row">
          <div className="prose">
            <Paragraphs text={pick(site, 'about')} />
            {site.motto && (
              <div className="motto">
                <span>{t('motto')}</span>
                <p lang="sa">{tx(site, 'motto')}</p>
                <small>{pick(site, 'motto_meaning')}</small>
              </div>
            )}
          </div>
          <div>
            <img className="about__logo" src="/logo.webp" width="260" height="260" alt="" />
            {site.facts?.length > 0 && (
              <>
                <h2 className="register__title">{t('atAGlance')}</h2>
                <dl className="register">
                  {site.facts.map((fact) => (
                    <div key={fact.label_hi}>
                      <dt>{pick(fact, 'label')}</dt>
                      <dd>{tx(fact, 'value')}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
        </div>
      </section>

      {site.principal_name && (
        <section className="band band--tint">
          <div className="wrap">
            <div className="sec-head"><h2>{t('principalMessage')}</h2></div>
            <figure className="principal principal--wide">
              {site.principal_photo && <img src={site.principal_photo} alt="" loading="lazy" />}
              <blockquote><Paragraphs text={pick(site, 'principal_message')} /></blockquote>
              <figcaption>
                <strong>{tx(site, 'principal_name')}</strong>
                {site.principal_title && <span>, {tx(site, 'principal_title')}</span>}
              </figcaption>
            </figure>
          </div>
        </section>
      )}
    </>
  )
}
