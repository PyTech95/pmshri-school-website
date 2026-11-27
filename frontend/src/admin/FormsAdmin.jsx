import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Download, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { api, formatDate } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { useLoad } from '../lib/site.jsx'
import { Confirm, Input, useFlash } from './ui.jsx'
import { useH } from './words.js'

const TYPES = [
  ['text', 'छोटा उत्तर (नाम आदि)'],
  ['textarea', 'लंबा उत्तर'],
  ['number', 'संख्या'],
  ['phone', 'मोबाइल नंबर'],
  ['date', 'तारीख'],
  ['email', 'ईमेल'],
  ['select', 'सूची में से एक चुनें'],
  ['radio', 'विकल्पों में से एक चुनें'],
  ['checkbox', 'एक से अधिक विकल्प चुनें'],
]
const hasOptions = (type) => ['select', 'radio', 'checkbox'].includes(type)
const isOpen = (form) => form.is_open && (!form.last_date || form.last_date >= new Date().toISOString().slice(0, 10))

export function FormsList() {
  const h = useH()
  const state = useLoad(() => api.get('/admin/forms'))
  const [removing, setRemoving] = useState(null)
  const [flash, setFlash] = useFlash()
  const { lang, tx } = useLang()
  const forms = state.data || []

  const remove = async () => {
    await api.del(`/admin/forms/${removing.id}`)
    setRemoving(null)
    setFlash('फ़ॉर्म हटा दिया गया।')
    state.reload()
  }

  return (
    <>
      <div className="a-head">
        <div><h1>{h`ऑनलाइन फ़ॉर्म`}</h1><p>{h`फ़ॉर्म बनाइए, बच्चे वेबसाइट पर भरेंगे। किसने भरा, उसकी सूची यहीं मिलेगी।`}</p></div>
        <Link className="a-btn" to="/admin/forms/new"><Plus size={18} aria-hidden="true" /> {h`नया फ़ॉर्म बनाएँ`}</Link>
      </div>
      {flash}
      {state.error && <p className="a-error" role="alert">{state.error.message}</p>}
      {state.loading && !state.data ? (
        <p className="a-muted">{h`लोड हो रहा है…`}</p>
      ) : forms.length === 0 ? (
        <p className="a-empty">{h`अभी कोई फ़ॉर्म नहीं है। “नया फ़ॉर्म बनाएँ” दबाकर पहला फ़ॉर्म बनाइए।`}</p>
      ) : (
        <div className="a-tablewrap">
          <table className="a-table">
            <thead>
              <tr><th scope="col">{h`फ़ॉर्म`}</th><th scope="col">{h`स्थिति`}</th><th scope="col">{h`अंतिम तिथि`}</th><th scope="col">{h`आवेदन`}</th><th scope="col"><span className="a-sr">{h`कार्य`}</span></th></tr>
            </thead>
            <tbody>
              {forms.map((form) => (
                <tr key={form.id}>
                  <td><strong>{tx(form, 'title')}</strong><br /><span className="a-muted">{h`${form.fields.length} प्रश्न`}</span></td>
                  <td><span className={'a-pill' + (isOpen(form) ? ' a-pill--on' : '')}>{isOpen(form) ? h('खुला है') : h('बंद है')}</span></td>
                  <td className="a-nowrap">{form.last_date ? formatDate(form.last_date, lang, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
                  <td><Link to={`/admin/forms/${form.id}/applications`}><Users size={15} aria-hidden="true" /> {h`${form.submissions} आवेदन देखें`}</Link></td>
                  <td className="a-rowactions">
                    <Link className="a-icon" to={`/admin/forms/${form.id}`} aria-label={h`बदलें: ${tx(form, 'title')}`}><Pencil size={17} aria-hidden="true" /></Link>
                    <button type="button" className="a-icon a-icon--danger" onClick={() => setRemoving(form)} aria-label={h`हटाएँ: ${tx(form, 'title')}`}><Trash2 size={17} aria-hidden="true" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {removing && (
        <Confirm
          title={h('फ़ॉर्म हटाना पक्का है?')}
          body={h`“${tx(removing, 'title')}” और इसके ${removing.submissions} आवेदन हमेशा के लिए हट जाएँगे। पहले आवेदनों की Excel सूची डाउनलोड कर लें।`}
          onYes={remove}
          onNo={() => setRemoving(null)}
        />
      )}
    </>
  )
}

const BLANK_QUESTION = { key: '', label: '', label_en: '', type: 'text', required: false, options: [], options_en: [] }
const BLANK_FORM = {
  title: '', title_en: '', description: '', description_en: '', last_date: '', is_open: true,
  fields: [{ ...BLANK_QUESTION, label: 'छात्र/छात्रा का नाम', label_en: "Student's name", required: true }],
}
const lines = (text) => text.split('\n').map((line) => line.trim())

export function FormEditor() {
  const h = useH()
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(id ? null : BLANK_FORM)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return
    api.get(`/admin/forms/${id}`).then(setForm).catch((err) => setLoadError(err.message))
  }, [id])

  if (loadError) return <p className="a-error" role="alert">{loadError}</p>
  if (!form) return <p className="a-muted">{h`लोड हो रहा है…`}</p>

  const set = (key) => (value) => setForm((old) => ({ ...old, [key]: value }))
  const setField = (index, patch) => setForm((old) => ({ ...old, fields: old.fields.map((f, i) => (i === index ? { ...f, ...patch } : f)) }))
  const move = (index, step) =>
    setForm((old) => {
      const fields = [...old.fields]
      const target = index + step
      if (target < 0 || target >= fields.length) return old
      ;[fields[index], fields[target]] = [fields[target], fields[index]]
      return { ...old, fields }
    })
  const addField = () => setForm((old) => ({ ...old, fields: [...old.fields, { ...BLANK_QUESTION }] }))
  const removeField = (index) => setForm((old) => ({ ...old, fields: old.fields.filter((_, i) => i !== index) }))

  const save = async (event) => {
    event.preventDefault()
    setError('')
    if (form.fields.length === 0) return setError(h('फ़ॉर्म में कम से कम एक प्रश्न जोड़ें।'))
    setSaving(true)
    try {
      const body = {
        title: form.title, title_en: form.title_en || '', description: form.description, description_en: form.description_en || '',
        last_date: form.last_date || '', is_open: form.is_open, fields: form.fields,
      }
      if (id) await api.put(`/admin/forms/${id}`, body)
      else await api.post('/admin/forms', body)
      navigate('/admin/forms')
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
    return undefined
  }

  return (
    <form onSubmit={save}>
      <div className="a-head">
        <div>
          <Link to="/admin/forms">{h`‹ सभी फ़ॉर्म`}</Link>
          <h1>{id ? h('फ़ॉर्म में बदलाव') : h('नया फ़ॉर्म')}</h1>
        </div>
        <button className="a-btn" type="submit" disabled={saving}>{saving ? h('सेव हो रहा है…') : h('फ़ॉर्म सेव करें')}</button>
      </div>

      <section className="a-card">
        <h2>{h`फ़ॉर्म की जानकारी`}</h2>
        <p className="a-note">{h`“English में” वाले खाने भरना ज़रूरी नहीं है। खाली छोड़ने पर English में वेबसाइट देखने वाले को हिंदी वाला ही दिखेगा।`}</p>
        <div className="a-grid2">
          <Input field={{ key: 'title', label: h('फ़ॉर्म का नाम (हिंदी)'), required: true, placeholder: h('जैसे: विज्ञान प्रदर्शनी – पंजीकरण') }} value={form.title} onChange={set('title')} />
          <Input field={{ key: 'title_en', label: h('फ़ॉर्म का नाम English में'), english: true, placeholder: 'Science exhibition – registration' }} value={form.title_en} onChange={set('title_en')} />
          <Input field={{ key: 'description', label: h('निर्देश (हिंदी) — फ़ॉर्म के ऊपर दिखेंगे'), type: 'textarea', rows: 3 }} value={form.description} onChange={set('description')} />
          <Input field={{ key: 'description_en', label: h('निर्देश English में'), type: 'textarea', rows: 3, english: true }} value={form.description_en} onChange={set('description_en')} />
          <Input field={{ key: 'last_date', label: h('अंतिम तिथि'), type: 'date', help: h('इस तारीख के बाद फ़ॉर्म अपने आप बंद हो जाएगा। खाली छोड़ें तो खुला रहेगा।') }} value={form.last_date} onChange={set('last_date')} />
          <Input field={{ key: 'is_open', label: h('फ़ॉर्म वेबसाइट पर खुला रखें'), type: 'checkbox' }} value={form.is_open} onChange={set('is_open')} />
        </div>
      </section>

      <section className="a-card">
        <h2>{h`प्रश्न`}</h2>
        <p className="a-help">{h`हर प्रश्न के लिए चुनें कि उत्तर किस तरह का होगा।`}</p>
        <ol className="a-questions">
          {form.fields.map((field, i) => (
            <li key={i}>
              <div className="a-question">
                <div className="a-field">
                  <label htmlFor={`q-${i}`}>{h`प्रश्न ${i + 1} (हिंदी)`}</label>
                  <input id={`q-${i}`} value={field.label} required maxLength={200} placeholder={h('जैसे: पिता का नाम')} onChange={(e) => setField(i, { label: e.target.value })} />
                </div>
                <div className="a-field">
                  <label htmlFor={`qe-${i}`}>{h`वही प्रश्न English में`}</label>
                  <input id={`qe-${i}`} value={field.label_en || ''} maxLength={200} lang="en" placeholder="Father's name" onChange={(e) => setField(i, { label_en: e.target.value })} />
                </div>
                <div className="a-field">
                  <label htmlFor={`qt-${i}`}>{h`उत्तर का प्रकार`}</label>
                  <select id={`qt-${i}`} value={field.type} onChange={(e) => setField(i, { type: e.target.value })}>
                    {TYPES.map(([value, label]) => <option key={value} value={value}>{h(label)}</option>)}
                  </select>
                </div>
                <label className="a-check"><input type="checkbox" checked={field.required} onChange={(e) => setField(i, { required: e.target.checked })} /> {h`भरना ज़रूरी`}</label>
                <div className="a-question__tools">
                  <button type="button" className="a-icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={h('ऊपर करें')}><ArrowUp size={16} aria-hidden="true" /></button>
                  <button type="button" className="a-icon" onClick={() => move(i, 1)} disabled={i === form.fields.length - 1} aria-label={h('नीचे करें')}><ArrowDown size={16} aria-hidden="true" /></button>
                  <button type="button" className="a-icon a-icon--danger" onClick={() => removeField(i)} aria-label={h`प्रश्न ${i + 1} हटाएँ`}><Trash2 size={16} aria-hidden="true" /></button>
                </div>
              </div>
              {hasOptions(field.type) && (
                <div className="a-grid2">
                  <div className="a-field">
                    <label htmlFor={`qo-${i}`}>{h`विकल्प हिंदी में (हर विकल्प नई पंक्ति में)`}</label>
                    <textarea id={`qo-${i}`} rows={3} required value={field.optionsText ?? field.options.join('\n')} placeholder={h('कला\nविज्ञान\nवाणिज्य')}
                      onChange={(e) => setField(i, { optionsText: e.target.value, options: lines(e.target.value) })} />
                  </div>
                  <div className="a-field">
                    <label htmlFor={`qoe-${i}`}>{h`वही विकल्प English में (उसी क्रम में)`}</label>
                    <textarea id={`qoe-${i}`} rows={3} lang="en" value={field.optionsEnText ?? (field.options_en || []).join('\n')} placeholder={'Arts\nScience\nCommerce'}
                      onChange={(e) => setField(i, { optionsEnText: e.target.value, options_en: lines(e.target.value) })} />
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
        {form.fields.length < 40 && (
          <button type="button" className="a-btn a-btn--plain" onClick={addField}><Plus size={16} aria-hidden="true" /> {h`प्रश्न जोड़ें`}</button>
        )}
      </section>

      {error && <p className="a-error" role="alert">{error}</p>}
      <div className="a-actions">
        <button className="a-btn" type="submit" disabled={saving}>{saving ? h('सेव हो रहा है…') : h('फ़ॉर्म सेव करें')}</button>
        <Link className="a-btn a-btn--plain" to="/admin/forms">{h`रद्द करें`}</Link>
      </div>
    </form>
  )
}

const PAGE = 50

export function Applications() {
  const h = useH()
  const { id } = useParams()
  const [form, setForm] = useState(null)
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState(null)
  const [flash, setFlash] = useFlash()
  const { lang, tx } = useLang()

  const load = (skip) => {
    setLoading(true)
    api
      .get(`/admin/forms/${id}/submissions?skip=${skip}&limit=${PAGE}`)
      .then((res) => {
        setForm(res.form)
        setTotal(res.total)
        setItems((old) => (skip === 0 ? res.items : [...old, ...res.items]))
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => load(0), [id])

  const remove = async () => {
    await api.del(`/admin/submissions/${removing.id}`)
    setRemoving(null)
    setFlash('आवेदन हटा दिया गया।')
    load(0)
  }
  // A chosen option is saved in Hindi. In English it is shown by the English name typed for that option.
  const inWords = (field, option) => {
    const at = lang === 'en' ? (field.options || []).indexOf(option) : -1
    return (at >= 0 && field.options_en?.[at]) || option
  }
  const show = (field, value) => (Array.isArray(value) ? value.map((v) => inWords(field, v)).join(', ') : inWords(field, value) || '—')

  if (error) return <p className="a-error" role="alert">{error}</p>
  if (!form) return <p className="a-muted">{h`लोड हो रहा है…`}</p>

  return (
    <>
      <div className="a-head">
        <div>
          <Link to="/admin/forms">{h`‹ सभी फ़ॉर्म`}</Link>
          <h1>{tx(form, 'title')}</h1>
          <p>{h`कुल ${total} आवेदन आए हैं।`}</p>
        </div>
        {total > 0 && (
          <button type="button" className="a-btn" onClick={() => api.download(`/admin/forms/${id}/submissions.csv`, h`${tx(form, 'title')}-आवेदन.csv`).catch((err) => setError(err.message))}>
            <Download size={18} aria-hidden="true" /> {h`Excel सूची डाउनलोड करें`}
          </button>
        )}
      </div>
      {flash}
      {total === 0 ? (
        <p className="a-empty">{h`इस फ़ॉर्म में अभी किसी ने आवेदन नहीं किया है।`}</p>
      ) : (
        <div className="a-tablewrap">
          <table className="a-table">
            <thead>
              <tr>
                <th scope="col">{h`रसीद`}</th>
                <th scope="col">{h`दिनांक`}</th>
                {form.fields.map((f) => <th scope="col" key={f.key}>{tx(f, 'label')}</th>)}
                <th scope="col"><span className="a-sr">{h`कार्य`}</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((sub) => (
                <tr key={sub.id}>
                  <td className="a-nowrap">{sub.ref}</td>
                  <td className="a-nowrap">{formatDate(sub.created_at, lang, { day: 'numeric', month: 'short' })}</td>
                  {form.fields.map((f) => <td key={f.key}>{show(f, sub.data[f.key])}</td>)}
                  <td className="a-rowactions">
                    <button type="button" className="a-icon a-icon--danger" onClick={() => setRemoving(sub)} aria-label={h`आवेदन ${sub.ref} हटाएँ`}><Trash2 size={17} aria-hidden="true" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && items.length < total && (
        <button type="button" className="a-btn a-btn--plain" onClick={() => load(items.length)}>{h`और आवेदन दिखाएँ`}</button>
      )}
      {removing && <Confirm title={h('आवेदन हटाना पक्का है?')} body={h`रसीद ${removing.ref} वाला आवेदन हमेशा के लिए हट जाएगा।`} onYes={remove} onNo={() => setRemoving(null)} />}
    </>
  )
}
