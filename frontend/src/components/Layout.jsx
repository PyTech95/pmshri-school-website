import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Mail, MapPin, Menu, Phone, X } from 'lucide-react'
import { useLang } from '../lib/i18n.jsx'
import { useSite } from '../lib/site.jsx'

const NAV = [
  ['/', 'home'],
  ['/about', 'about'],
  ['/teachers', 'teachers'],
  ['/facilities', 'facilities'],
  ['/notices', 'notices'],
  ['/results', 'results'],
  ['/forms', 'forms'],
  ['/toppers', 'toppers'],
  ['/gallery', 'gallery'],
  ['/contact', 'contact'],
]

const telHref = (number) => 'tel:' + String(number).replace(/[^\d+]/g, '')

export default function Layout() {
  const { site } = useSite()
  const { lang, setLang, t, pick, tx } = useLang()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }, [location.pathname])

  useEffect(() => {
    const name = pick(site, 'name')
    if (name) document.title = `${name}, ${pick(site, 'place')}`
    const about = pick(site, 'about').split(/\n/)[0]
    const meta = document.querySelector('meta[name="description"]')
    if (meta && about) meta.setAttribute('content', about)
  }, [site, pick])

  const firstPhone = site?.phones?.[0]

  return (
    <>
      <a className="skip" href="#main">{t('skip')}</a>
      {site?.demo_mode && <p className="demo-ribbon">{t('demoRibbon')}</p>}

      <div className="topbar">
        <div className="wrap topbar__in">
          <div className="topbar__contact">
            {firstPhone && (
              <a href={telHref(firstPhone.number)}><Phone size={15} aria-hidden="true" /> {firstPhone.number}</a>
            )}
            {site?.email && (
              <a href={`mailto:${site.email}`} className="topbar__mail"><Mail size={15} aria-hidden="true" /> {site.email}</a>
            )}
          </div>
          <div className="langswitch" role="group" aria-label="भाषा / Language">
            <button type="button" aria-pressed={lang === 'hi'} onClick={() => setLang('hi')} lang="hi">हिंदी</button>
            <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">English</button>
          </div>
        </div>
      </div>

      <header className="masthead">
        <div className="wrap masthead__in">
          <Link to="/" className="masthead__brand">
            <img src="/logo-192.webp" width="92" height="92" alt="" />
            <span>
              <span className="masthead__name">{pick(site, 'name') || ' '}</span>
              <span className="masthead__place">{pick(site, 'place')}</span>
              {lang === 'hi' && <span className="masthead__alt" lang="en">{site?.name_en}</span>}
            </span>
          </Link>
          {site?.motto && (
            <p className="masthead__motto">
              <span lang="sa">{tx(site, 'motto')}</span>
              <small>{pick(site, 'motto_meaning')}</small>
              {site.established && <small className="masthead__est">{t('established')} {site.established}</small>}
            </p>
          )}
        </div>
      </header>

      <nav className="mainnav" aria-label={t('menu')}>
        <div className="wrap">
          <button type="button" className="mainnav__toggle" aria-expanded={menuOpen} aria-controls="mainnav-list" onClick={() => setMenuOpen((o) => !o)}>
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />} {t('menu')}
          </button>
          <ul id="mainnav-list" className={menuOpen ? 'is-open' : ''}>
            {NAV.map(([to, key]) => (
              <li key={to}>
                <NavLink to={to} end={to === '/'}>{t(key)}</NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
      <div className="toran" aria-hidden="true" />

      <main id="main">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="toran toran--up" aria-hidden="true" />
        <div className="wrap footer__grid">
          <div>
            <img src="/logo-192.webp" width="72" height="72" alt="" loading="lazy" />
            <p className="footer__name">{pick(site, 'name')}</p>
            <p>{pick(site, 'place')}</p>
            {site?.motto && <p className="footer__motto" lang="sa">{tx(site, 'motto')}</p>}
          </div>
          <div>
            <h2>{t('contact')}</h2>
            <address>
              <p><MapPin size={16} aria-hidden="true" /> <span>{pick(site, 'address')}{site?.pin ? ` – ${site.pin}` : ''}</span></p>
              {(site?.phones || []).map((p) => (
                <p key={p.label + p.number}>
                  <Phone size={16} aria-hidden="true" /> <span>{tx(p, 'label') && `${tx(p, 'label')}: `}<a href={telHref(p.number)}>{p.number}</a></span>
                </p>
              ))}
              {site?.email && <p><Mail size={16} aria-hidden="true" /> <a href={`mailto:${site.email}`}>{site.email}</a></p>}
            </address>
          </div>
          <div>
            <h2>{t('quickLinks')}</h2>
            <ul className="footer__links">
              {NAV.slice(1).map(([to, key]) => (
                <li key={to}><Link to={to}>{t(key)}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer__base">
          <div className="wrap">
            <p>© {new Date().getFullYear()} {pick(site, 'name')}. {t('rights')}.</p>
            <p>
              {site?.credit_name && (
                <>
                  {t('builtBy')}: {site.credit_url ? <a href={site.credit_url} target="_blank" rel="noopener noreferrer">{site.credit_name}</a> : site.credit_name}
                  <span aria-hidden="true"> | </span>
                </>
              )}
              <Link to="/admin">{t('adminLogin')}</Link>
            </p>
          </div>
        </div>
      </footer>
    </>
  )
}

/** Title strip used at the top of every inner page. */
export function PageHead({ title, lead, back }) {
  return (
    <div className="pagehead">
      <div className="wrap">
        {back && <Link className="pagehead__back" to={back.to}>‹ {back.label}</Link>}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
    </div>
  )
}

/** Splits text typed in the admin panel into paragraphs. */
export function Paragraphs({ text }) {
  return String(text || '')
    .split(/\n\s*\n|\n/)
    .filter((p) => p.trim())
    .map((p, i) => <p key={i}>{p}</p>)
}
