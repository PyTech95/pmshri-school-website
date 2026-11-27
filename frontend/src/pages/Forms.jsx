import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { api, formatDate } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { Loader, useLoad } from '../lib/site.jsx'
import { PageHead, Paragraphs } from '../components/Layout.jsx'

export function Forms() {
  const { t, tx, lang } = useLang()
  const state = useLoad(() => api.get('/public/forms'))
  return (
    <>
      <PageHead title={t('forms')} lead={t('formsLead')} />
      <section className="band">
        <div className="wrap wrap--narrow">
          <Loader state={state}>
            {(forms) =>
              forms.length === 0 ? (
                <p className="status">{t('noForms')}</p>
              ) : (
                <ul className="formlist">
                  {forms.map((f) => (
                    <li key={f.id}>
                      <div>
                        <h2>{tx(f, 'title')}</h2>
                        {tx(f, 'description') && <p>{tx(f, 'description')}</p>}
                        <p className="formlist__date">
                          {f.last_date ? `${t('lastDate')}: ${formatDate(f.last_date, lang)}` : t('noLastDate')}
                        </p>
                      </div>
                      <Link className="btn" to={`/forms/${f.id}`}>{t('openForm')}</Link>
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

function Field({ field, value, error, onChange }) {
  const { t, tx, lang } = useLang()
  // The Hindi option is what gets saved; the English text is only what an English reader sees.
  const optionText = (option, i) => (lang === 'en' && field.options_en?.[i]) || option
  const id = `fld-${field.key}`
  const describedBy = error ? `${id}-err` : undefined
  const common = { id, name: field.key, required: field.required, 'aria-invalid': !!error, 'aria-describedby': describedBy }
  const label = (
    <>
      {tx(field, 'label')} {field.required && <span className="req">({t('required')})</span>}
    </>
  )

  let control
  if (field.type === 'textarea') {
    control = <textarea {...common} rows={4} value={value || ''} maxLength={2000} onChange={(e) => onChange(e.target.value)} />
  } else if (field.type === 'select') {
    control = (
      <select {...common} value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">— {t('choose')} —</option>
        {field.options.map((o, i) => <option key={o} value={o}>{optionText(o, i)}</option>)}
      </select>
    )
  } else if (field.type === 'radio' || field.type === 'checkbox') {
    const picked = field.type === 'checkbox' ? value || [] : value
    const toggle = (option) => {
      if (field.type === 'radio') return onChange(option)
      onChange(picked.includes(option) ? picked.filter((o) => o !== option) : [...picked, option])
    }
    return (
      <fieldset className={'field' + (error ? ' has-error' : '')} aria-describedby={describedBy}>
        <legend>{label}</legend>
        <div className="choices">
          {field.options.map((o, i) => (
            <label key={o}>
              <input
                type={field.type}
                name={field.key}
                value={o}
                checked={field.type === 'radio' ? picked === o : picked.includes(o)}
                onChange={() => toggle(o)}
              />
              {optionText(o, i)}
            </label>
          ))}
        </div>
        {error && <p className="field__error" id={`${id}-err`}>{error}</p>}
      </fieldset>
    )
  } else {
    const types = { number: 'text', phone: 'tel', email: 'email', date: 'date', text: 'text' }
    const extra =
      field.type === 'phone' ? { inputMode: 'numeric', autoComplete: 'tel-national', maxLength: 12 } : field.type === 'number' ? { inputMode: 'decimal' } : {}
    control = <input {...common} {...extra} type={types[field.type] || 'text'} value={value || ''} maxLength={field.type === 'date' ? undefined : 300} onChange={(e) => onChange(e.target.value)} />
  }

  return (
    <div className={'field' + (error ? ' has-error' : '')}>
      <label htmlFor={id}>{label}</label>
      {control}
      {error && <p className="field__error" id={`${id}-err`}>{error}</p>}
    </div>
  )
}

export function FormFill() {
  const { id } = useParams()
  const { t, tx, lang } = useLang()
  const state = useLoad(() => api.get(`/public/forms/${id}`), [id])
  const [values, setValues] = useState({})
  const [trap, setTrap] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')
    try {
      const res = await api.post(`/public/forms/${id}/submit`, { data: values, website: trap })
      setDone(res.ref)
      window.scrollTo(0, 0)
    } catch (err) {
      setErrors(err.detail?.fields || {})
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Loader state={state}>
      {(form) => (
        <>
          <PageHead title={tx(form, 'title')} lead={form.last_date ? `${t('lastDate')}: ${formatDate(form.last_date, lang)}` : ''} back={{ to: '/forms', label: t('backToForms') }} />
          <section className="band">
            <div className="wrap wrap--narrow">
              {done ? (
                <div className="done" role="status">
                  <CheckCircle2 size={44} aria-hidden="true" />
                  <h2>{t('formDone')}</h2>
                  <p className="done__ref">{t('formRef')}: <strong>{done}</strong></p>
                  <p>{t('formRefNote')}</p>
                  <Link className="btn btn--ghost" to="/forms">{t('fillAnother')}</Link>
                </div>
              ) : !form.accepting ? (
                <p className="status status--error">{t('formClosed')}</p>
              ) : (
                <form className="sheet" onSubmit={submit} noValidate>
                  {tx(form, 'description') && <div className="sheet__intro"><Paragraphs text={tx(form, 'description')} /></div>}
                  {form.fields.map((field) => (
                    <Field
                      key={field.key}
                      field={field}
                      value={values[field.key]}
                      error={errors[field.key]}
                      onChange={(v) => setValues((old) => ({ ...old, [field.key]: v }))}
                    />
                  ))}
                  <div className="hp" aria-hidden="true">
                    <label>Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} /></label>
                  </div>
                  {message && <p className="status status--error" role="alert">{message}</p>}
                  <button className="btn" type="submit" disabled={busy}>{busy ? t('sending') : t('sendForm')}</button>
                </form>
              )}
            </div>
          </section>
        </>
      )}
    </Loader>
  )
}
