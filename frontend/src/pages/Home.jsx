import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ClipboardList, FileText, Images, Users } from 'lucide-react'
import { api, formatDate } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { Loader, useLoad, useSite } from '../lib/site.jsx'
import { Paragraphs } from '../components/Layout.jsx'

function Slider({ slides }) {
  const { t, tx } = useLang()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = slides.length

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (paused || still || count < 2) return undefined
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 6000)
    return () => clearInterval(timer)
  }, [paused, count])

  if (!count) return <div className="slider slider--empty"><img src="/logo.webp" alt="" /></div>
  const go = (step) => setIndex((i) => (i + step + count) % count)

  return (
    <section
      className="slider"
      aria-roledescription="carousel"
      aria-label={t('gallery')}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((slide, i) => (
        <figure key={slide.id} className={i === index ? 'is-on' : ''} aria-hidden={i !== index}>
          <img src={slide.image} alt={tx(slide, 'caption')} loading={i === 0 ? 'eager' : 'lazy'} />
          {tx(slide, 'caption') && <figcaption>{tx(slide, 'caption')}</figcaption>}
        </figure>
      ))}
      {count > 1 && (
        <div className="slider__nav">
          <button type="button" onClick={() => go(-1)} aria-label={t('previous')}><ChevronLeft size={20} aria-hidden="true" /></button>
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              className={'slider__dot' + (i === index ? ' is-on' : '')}
              aria-label={`${t('slide')} ${i + 1}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
            />
          ))}
          <button type="button" onClick={() => go(1)} aria-label={t('next')}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      )}
    </section>
  )
}

function NoticeBoard({ notices }) {
  const { t, tx, lang } = useLang()
  return (
    <aside className="board" aria-labelledby="board-title">
      <h2 id="board-title">{t('noticeBoard')}</h2>
      {notices.length === 0 ? (
        <p className="board__empty">{t('noNotices')}</p>
      ) : (
        <ul>
          {notices.slice(0, 5).map((n) => (
            <li key={n.id}>
              <Link to={`/notices/${n.id}`}>
                <time dateTime={n.date}>{formatDate(n.date, lang, { day: 'numeric', month: 'short' })}</time>
                <span>
                  {tx(n, 'title')}
                  {n.pinned && <em>{t('pinned')}</em>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link className="board__all" to="/notices">{t('allNotices')}</Link>
      <div className="board__tray" aria-hidden="true"><i /><i /><b /></div>
    </aside>
  )
}

export default function Home() {
  const { t, tx, lang, pick } = useLang()
  const { site } = useSite()
  const state = useLoad(() => api.get('/public/home'))

  const quick = [
    ['/results', ClipboardList, 'seeResult', 'seeResultSub'],
    ['/forms', FileText, 'fillForm', 'fillFormSub'],
    ['/teachers', Users, 'meetTeachers', 'meetTeachersSub'],
    ['/gallery', Images, 'seeGallery', 'seeGallerySub'],
  ]
  const aboutIntro = pick(site, 'about').split(/\n\s*\n/)[0] || ''

  return (
    <Loader state={state}>
      {(home) => (
        <>
          <div className="wrap hero">
            <Slider slides={home.slides} />
            <NoticeBoard notices={home.notices} />
          </div>

          <div className="wrap">
            <ul className="quick">
              {quick.map(([to, Icon, title, sub]) => (
                <li key={to}>
                  <Link to={to}>
                    <Icon size={30} strokeWidth={1.6} aria-hidden="true" />
                    <span>
                      <strong>{t(title)}</strong>
                      <small>{t(sub)}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <section className="band">
            <div className="wrap about-row">
              <div>
                <div className="sec-head"><h2>{t('aboutTitle')}</h2></div>
                <p className="lead">{aboutIntro}</p>
                {site?.principal_name && (
                  <figure className="principal">
                    {site.principal_photo && <img src={site.principal_photo} alt="" loading="lazy" />}
                    <blockquote><Paragraphs text={pick(site, 'principal_message')} /></blockquote>
                    <figcaption>
                      <strong>{tx(site, 'principal_name')}</strong>
                      {site.principal_title && <span>, {tx(site, 'principal_title')}</span>}
                    </figcaption>
                  </figure>
                )}
                <Link className="btn btn--ghost" to="/about">{t('readMore')}</Link>
              </div>
              {site?.facts?.length > 0 && (
                <div>
                  <h3 className="register__title">{t('atAGlance')}</h3>
                  <dl className="register">
                    {site.facts.map((fact) => (
                      <div key={fact.label_hi}>
                        <dt>{pick(fact, 'label')}</dt>
                        <dd>{tx(fact, 'value')}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </section>

          {home.facilities.length > 0 && (
            <section className="band band--tint">
              <div className="wrap">
                <div className="sec-head">
                  <h2>{t('ourFacilities')}</h2>
                  <Link to="/facilities">{t('allFacilities')}</Link>
                </div>
                <ul className="tiles">
                  {home.facilities.map((f) => (
                    <li key={f.id}>
                      {f.image && <img className="frame" src={f.image} alt="" loading="lazy" />}
                      <h3>{tx(f, 'title')}</h3>
                      <p>{tx(f, 'description')}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          {home.toppers.length > 0 && (
            <section className="band">
              <div className="wrap">
                <div className="sec-head">
                  <h2>{t('ourToppers')} <span className="sec-head__year">{home.toppers[0].year}</span></h2>
                  <Link to="/toppers">{t('allToppers')}</Link>
                </div>
                <TopperList items={home.toppers} />
              </div>
            </section>
          )}

          {home.albums.length > 0 && (
            <section className="band band--tint">
              <div className="wrap">
                <div className="sec-head">
                  <h2>{t('fromGallery')}</h2>
                  <Link to="/gallery">{t('allAlbums')}</Link>
                </div>
                <AlbumGrid albums={home.albums} lang={lang} />
              </div>
            </section>
          )}
        </>
      )}
    </Loader>
  )
}

export function TopperList({ items }) {
  const { t, tx } = useLang()
  return (
    <ul className="toppers">
      {items.map((s) => (
        <li key={s.id}>
          <div className="toppers__photo">
            <img className="frame" src={s.photo || '/logo-192.webp'} alt="" loading="lazy" />
            <span className="toppers__rank"><small>{t('rank')}</small>{s.rank}</span>
          </div>
          <h3>{tx(s, 'name')}</h3>
          <p>{tx(s, 'exam')}</p>
          {s.score && <p className="toppers__score">{s.score}</p>}
        </li>
      ))}
    </ul>
  )
}

export function AlbumGrid({ albums, lang }) {
  const { t, tx } = useLang()
  return (
    <ul className="albums">
      {albums.map((a) => (
        <li key={a.id}>
          <Link to={`/gallery/${a.id}`}>
            {a.cover ? <img className="frame" src={a.cover} alt="" loading="lazy" /> : <div className="frame frame--blank" />}
            <h3>{tx(a, 'title')}</h3>
            <p>{formatDate(a.date, lang)}, {a.count} {t('photos')}</p>
          </Link>
        </li>
      ))}
    </ul>
  )
}
