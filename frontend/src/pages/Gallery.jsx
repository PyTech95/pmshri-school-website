import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { api, formatDate } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { Loader, useLoad } from '../lib/site.jsx'
import { PageHead } from '../components/Layout.jsx'
import { AlbumGrid } from './Home.jsx'

export function Gallery() {
  const { t, lang } = useLang()
  const state = useLoad(() => api.get('/public/albums'))
  return (
    <>
      <PageHead title={t('gallery')} lead={t('galleryLead')} />
      <section className="band">
        <div className="wrap">
          <Loader state={state}>
            {(albums) => (albums.length ? <AlbumGrid albums={albums} lang={lang} /> : <p className="status">{t('nothingYet')}</p>)}
          </Loader>
        </div>
      </section>
    </>
  )
}

function Lightbox({ photos, index, onClose, onMove }) {
  const { t, tx } = useLang()
  const closeRef = useRef(null)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onMove(-1)
      if (e.key === 'ArrowRight') onMove(1)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose, onMove])

  const photo = photos[index]
  const caption = tx(photo, 'caption')
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={caption || t('gallery')} onClick={onClose}>
      <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label={t('close')}><X aria-hidden="true" /></button>
      {photos.length > 1 && (
        <button type="button" className="lightbox__prev" aria-label={t('previous')} onClick={(e) => { e.stopPropagation(); onMove(-1) }}><ChevronLeft size={32} aria-hidden="true" /></button>
      )}
      <figure onClick={(e) => e.stopPropagation()}>
        <img src={photo.url} alt={caption} />
        <figcaption>{caption} <span>{index + 1} / {photos.length}</span></figcaption>
      </figure>
      {photos.length > 1 && (
        <button type="button" className="lightbox__next" aria-label={t('next')} onClick={(e) => { e.stopPropagation(); onMove(1) }}><ChevronRight size={32} aria-hidden="true" /></button>
      )}
    </div>
  )
}

export function Album() {
  const { id } = useParams()
  const { t, tx, lang } = useLang()
  const state = useLoad(() => api.get(`/public/albums/${id}`), [id])
  const [open, setOpen] = useState(null)
  const count = state.data?.photos?.length || 0

  const close = useCallback(() => setOpen(null), [])
  const move = useCallback((step) => setOpen((i) => (i === null ? i : (i + step + count) % count)), [count])

  return (
    <Loader state={state}>
      {(album) => (
        <>
          <PageHead title={tx(album, 'title')} lead={[formatDate(album.date, lang), tx(album, 'description')].filter(Boolean).join(' — ')} back={{ to: '/gallery', label: t('backToGallery') }} />
          <section className="band">
            <div className="wrap">
              {album.photos.length === 0 ? (
                <p className="status">{t('nothingYet')}</p>
              ) : (
                <ul className="photos">
                  {album.photos.map((photo, i) => (
                    <li key={photo.url + i}>
                      <button type="button" onClick={() => setOpen(i)} aria-label={tx(photo, 'caption') || `${t('slide')} ${i + 1}`}>
                        <img className="frame" src={photo.url} alt={tx(photo, 'caption')} loading="lazy" />
                      </button>
                      {tx(photo, 'caption') && <p>{tx(photo, 'caption')}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
          {open !== null && <Lightbox photos={album.photos} index={open} onClose={close} onMove={move} />}
        </>
      )}
    </Loader>
  )
}
