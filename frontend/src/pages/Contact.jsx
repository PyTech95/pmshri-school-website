import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { useLang } from '../lib/i18n.jsx'
import { useSite } from '../lib/site.jsx'
import { PageHead } from '../components/Layout.jsx'

export default function Contact() {
  const { t, tx, pick } = useLang()
  const { site } = useSite()
  if (!site) return <p className="status">{t('loading')}</p>

  const mapQuery = encodeURIComponent(`${site.name_en || site.name_hi} ${site.place_en || site.place_hi} ${site.pin || ''}`)

  return (
    <>
      <PageHead title={t('contact')} lead={t('contactLead')} />
      <section className="band">
        <div className="wrap wrap--narrow">
          <dl className="contact">
            <div>
              <dt><MapPin size={20} aria-hidden="true" /> {t('address')}</dt>
              <dd>
                {pick(site, 'name')}<br />
                {pick(site, 'address')}
                {site.pin && <><br />{t('pin')}: {site.pin}</>}
                <br />
                <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer">{t('openMap')}</a>
              </dd>
            </div>
            {site.phones?.length > 0 && (
              <div>
                <dt><Phone size={20} aria-hidden="true" /> {t('phone')}</dt>
                <dd>
                  {site.phones.map((p) => (
                    <p key={p.label + p.number}>
                      {tx(p, 'label') && <span>{tx(p, 'label')}: </span>}
                      <a href={'tel:' + p.number.replace(/[^\d+]/g, '')}>{p.number}</a>
                    </p>
                  ))}
                </dd>
              </div>
            )}
            {site.email && (
              <div>
                <dt><Mail size={20} aria-hidden="true" /> {t('email')}</dt>
                <dd><a href={`mailto:${site.email}`}>{site.email}</a></dd>
              </div>
            )}
            {pick(site, 'office_hours') && (
              <div>
                <dt><Clock size={20} aria-hidden="true" /> {t('officeHours')}</dt>
                <dd>{pick(site, 'office_hours')}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>
    </>
  )
}
