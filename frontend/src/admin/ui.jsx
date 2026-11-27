import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, FileText, Trash2, Upload, X } from 'lucide-react'
import { api } from '../lib/api.js'
import { useH } from './words.js'

export function Modal({ title, onClose, children, wide = false }) {
  const h = useH()
  const ref = useRef(null)
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="a-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'a-modal' + (wide ? ' a-modal--wide' : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header>
          <h2>{title}</h2>
          <button type="button" className="a-icon" onClick={onClose} aria-label={h('बंद करें')}><X size={20} aria-hidden="true" /></button>
        </header>
        <div className="a-modal__body">{children}</div>
      </div>
    </div>
  )
}

export function Confirm({ title, body, action, onYes, onNo }) {
  const h = useH()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async () => {
    setBusy(true)
    setError('')
    try {
      await onYes()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <Modal title={title} onClose={onNo}>
      <p>{body}</p>
      {error && <p className="a-error" role="alert">{error}</p>}
      <div className="a-actions">
        <button type="button" className="a-btn a-btn--danger" onClick={run} disabled={busy}>{action || h('हटाएँ')}</button>
        <button type="button" className="a-btn a-btn--plain" onClick={onNo}>{h`रहने दें`}</button>
      </div>
    </Modal>
  )
}

/** Short message that disappears by itself after a save or delete. Give it the Hindi text; it is shown in the chosen language. */
export function useFlash() {
  const h = useH()
  const [text, setText] = useState('')
  useEffect(() => {
    if (!text) return undefined
    const timer = setTimeout(() => setText(''), 3500)
    return () => clearTimeout(timer)
  }, [text])
  const node = text ? <p className="a-flash" role="status">{h(text)}</p> : null
  return [node, setText]
}

export function ImageField({ value, onChange }) {
  const h = useH()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef(null)
  const pick = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      onChange((await api.upload(file)).url)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="a-image">
      {value ? <img src={value} alt="" /> : <div className="a-image__blank">{h`फोटो नहीं चुनी गई`}</div>}
      <div>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pick} />
        <button type="button" className="a-btn a-btn--plain" onClick={() => input.current.click()} disabled={busy}>
          <Upload size={16} aria-hidden="true" /> {busy ? h('अपलोड हो रही है…') : value ? h('दूसरी फोटो चुनें') : h('फोटो चुनें')}
        </button>
        {value && <button type="button" className="a-btn a-btn--plain" onClick={() => onChange('')}>{h`हटाएँ`}</button>}
        <p className="a-help">{h`JPG, PNG या WEBP। मोबाइल की बड़ी फोटो अपने आप छोटी हो जाती है।`}</p>
        {error && <p className="a-error" role="alert">{error}</p>}
      </div>
    </div>
  )
}

export function FileField({ value, onChange }) {
  const h = useH()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef(null)
  const pick = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      onChange((await api.upload(file)).url)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" hidden onChange={pick} />
      {value && (
        <p className="a-file"><FileText size={16} aria-hidden="true" /> <a href={value} target="_blank" rel="noopener noreferrer">{h`संलग्न फ़ाइल देखें`}</a></p>
      )}
      <button type="button" className="a-btn a-btn--plain" onClick={() => input.current.click()} disabled={busy}>
        <Upload size={16} aria-hidden="true" /> {busy ? h('अपलोड हो रही है…') : value ? h('दूसरी फ़ाइल चुनें') : h('PDF या फोटो चुनें')}
      </button>
      {value && <button type="button" className="a-btn a-btn--plain" onClick={() => onChange('')}>{h`हटाएँ`}</button>}
      {error && <p className="a-error" role="alert">{error}</p>}
    </div>
  )
}

/** Several photos with captions (used for gallery albums). */
export function PhotosField({ value = [], onChange }) {
  const h = useH()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const input = useRef(null)

  const pick = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return
    setError('')
    const added = []
    for (let i = 0; i < files.length; i += 1) {
      setBusy(h`${i + 1} / ${files.length} अपलोड हो रही है…`)
      try {
        added.push({ url: (await api.upload(files[i])).url, caption: '', caption_en: '' })
      } catch (err) {
        setError(`${files[i].name}: ${err.message}`)
      }
    }
    onChange([...value, ...added])
    setBusy('')
  }
  const edit = (index, key, text) => onChange(value.map((p, i) => (i === index ? { ...p, [key]: text } : p)))
  const remove = (index) => onChange(value.filter((_, i) => i !== index))
  const move = (index, step) => {
    const next = [...value]
    const target = index + step
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pick} />
      <button type="button" className="a-btn a-btn--plain" onClick={() => input.current.click()} disabled={!!busy}>
        <Upload size={16} aria-hidden="true" /> {busy || h('फोटो जोड़ें (एक साथ कई चुन सकते हैं)')}
      </button>
      {error && <p className="a-error" role="alert">{error}</p>}
      <ul className="a-photos">
        {value.map((photo, i) => (
          <li key={photo.url + i}>
            <img src={photo.url} alt="" />
            <input value={photo.caption} maxLength={200} placeholder={h('फोटो के नीचे की पंक्ति (हिंदी)')} aria-label={h`फोटो ${i + 1} का विवरण हिंदी में`} onChange={(e) => edit(i, 'caption', e.target.value)} />
            <input value={photo.caption_en || ''} maxLength={200} lang="en" placeholder={h('वही पंक्ति English में')} aria-label={h`फोटो ${i + 1} का विवरण English में`} onChange={(e) => edit(i, 'caption_en', e.target.value)} />
            <button type="button" className="a-icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={h('ऊपर करें')}><ArrowUp size={16} aria-hidden="true" /></button>
            <button type="button" className="a-icon" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label={h('नीचे करें')}><ArrowDown size={16} aria-hidden="true" /></button>
            <button type="button" className="a-icon a-icon--danger" onClick={() => remove(i)} aria-label={h('फोटो हटाएँ')}><Trash2 size={16} aria-hidden="true" /></button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** One labelled input, chosen by field.type. */
export function Input({ field, value, onChange }) {
  const h = useH()
  const id = `in-${field.key}`
  if (field.type === 'checkbox') {
    return (
      <label className="a-check">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {h(field.label)}
        {field.help && <span className="a-help">{h(field.help)}</span>}
      </label>
    )
  }
  let control
  if (field.type === 'image') control = <ImageField value={value} onChange={onChange} />
  else if (field.type === 'file') control = <FileField value={value} onChange={onChange} />
  else if (field.type === 'photos') control = <PhotosField value={value} onChange={onChange} />
  else if (field.type === 'textarea') control = <textarea id={id} rows={field.rows || 4} value={value ?? ''} required={field.required} maxLength={6000} lang={field.english ? 'en' : undefined} onChange={(e) => onChange(e.target.value)} />
  else if (field.type === 'select')
    control = (
      <select id={id} value={value ?? ''} required={field.required} onChange={(e) => onChange(e.target.value)}>
        {field.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{h(o.label ?? o)}</option>)}
      </select>
    )
  else
    control = (
      <input
        id={id}
        type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : field.type === 'password' ? 'password' : 'text'}
        value={value ?? ''}
        required={field.required}
        min={field.min}
        max={field.max}
        step={field.step}
        maxLength={field.type === 'text' || !field.type ? field.maxLength || 300 : undefined}
        placeholder={field.placeholder ? h(field.placeholder) : undefined}
        autoComplete={field.autoComplete || 'off'}
        lang={field.english ? 'en' : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  return (
    <div className="a-field">
      <label htmlFor={id}>{h(field.label)}{field.required && <span className="a-req"> *</span>}</label>
      {control}
      {field.help && <p className="a-help">{h(field.help)}</p>}
    </div>
  )
}
