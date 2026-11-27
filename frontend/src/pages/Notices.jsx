import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Paperclip } from 'lucide-react'
import { api, formatDate } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { Loader, useLoad } from '../lib/site.jsx'
import { PageHead, Paragraphs } from '../components/Layout.jsx'

const PAGE = 15

export function Notices() {
  const { t, tx, category, lang } = useLang()
  const snippet = (text) => (text.length > 150 ? text.slice(0, 150) + '…' : text)
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = (skip) => {
    setLoading(true)
    setError(null)
    api
      .get(`/public/notices?skip=${skip}&limit=${PAGE}`)
      .then((res) => {
        setItems((old) => (skip === 0 ? res.items : [...old, ...res.items]))
        setTotal(res.total)
      })
      .catch(setError)
      .finally(() => setLoading(false))
  }
  useEffect(() => load(0), [])

  return (
    <>
      <PageHead title={t('notices')} lead={t('noticesLead')} />
      <section className="band">
        <div className="wrap wrap--narrow">
          {items.length === 0 && !loading && !error && <p className="status">{t('noNotices')}</p>}
          <ul className="noticelist">
            {items.map((n) => (
              <li key={n.id}>
                <time dateTime={n.date}>
                  <b>{formatDate(n.date, lang, { day: 'numeric' })}</b>
                  {formatDate(n.date, lang, { month: 'short', year: 'numeric' })}
                </time>
                <div>
                  <h2><Link to={`/notices/${n.id}`}>{tx(n, 'title')}</Link></h2>
                  <p className="noticelist__meta">
                    {n.category && <span className="tag">{category(n.category)}</span>}
                    {n.pinned && <span className="tag tag--hot">{t('pinned')}</span>}
                    {n.attachment && <span className="tag"><Paperclip size={13} aria-hidden="true" /> PDF</span>}
                  </p>
                  {tx(n, 'body') && <p className="noticelist__body">{snippet(tx(n, 'body'))}</p>}
                </div>
              </li>
            ))}
          </ul>
          {error && <p className="status status--error" role="alert">{t('loadError')}</p>}
          {loading && <p className="status" role="status">{t('loading')}</p>}
          {!loading && items.length < total && (
            <button type="button" className="btn btn--ghost" onClick={() => load(items.length)}>{t('moreNotices')}</button>
          )}
        </div>
      </section>
    </>
  )
}

export function NoticeDetail() {
  const { id } = useParams()
  const { t, tx, category, lang } = useLang()
  const state = useLoad(() => api.get(`/public/notices/${id}`), [id])
  return (
    <Loader state={state}>
      {(n) => (
        <>
          <PageHead title={tx(n, 'title')} lead={formatDate(n.date, lang)} back={{ to: '/notices', label: t('backToNotices') }} />
          <section className="band">
            <div className="wrap wrap--narrow prose">
              {n.category && <p><span className="tag">{category(n.category)}</span></p>}
              <Paragraphs text={tx(n, 'body')} />
              {n.attachment && (
                <p>
                  <a className="btn" href={n.attachment} target="_blank" rel="noopener noreferrer">
                    <Paperclip size={18} aria-hidden="true" /> {t('attachment')}
                  </a>
                </p>
              )}
            </div>
          </section>
        </>
      )}
    </Loader>
  )
}
