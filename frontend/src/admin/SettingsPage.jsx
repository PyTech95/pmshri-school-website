import { useEffect, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { api } from '../lib/api.js'
import { useLoad } from '../lib/site.jsx'
import { Input, useFlash } from './ui.jsx'
import { useH } from './words.js'

const GROUPS = [
  {
    title: 'विद्यालय का नाम',
    fields: [
      { key: 'name_hi', label: 'नाम (हिंदी)', required: true },
      { key: 'name_en', label: 'नाम (English)', english: true },
      { key: 'place_hi', label: 'स्थान (हिंदी)', placeholder: 'गाँव, प्रखंड, ज़िला' },
      { key: 'place_en', label: 'स्थान (English)', english: true },
      { key: 'motto', label: 'ध्येय वाक्य' },
      { key: 'motto_en', label: 'ध्येय वाक्य English अक्षरों में', english: true },
      { key: 'motto_meaning_hi', label: 'ध्येय वाक्य का अर्थ (हिंदी)' },
      { key: 'motto_meaning_en', label: 'ध्येय वाक्य का अर्थ (English)', english: true },
      { key: 'established', label: 'स्थापना वर्ष', maxLength: 10 },
    ],
  },
  {
    title: 'पता और संपर्क (वेबसाइट के नीचे दिखता है)',
    fields: [
      { key: 'address_hi', label: 'पता (हिंदी)', type: 'textarea', rows: 2 },
      { key: 'address_en', label: 'पता (English)', type: 'textarea', rows: 2 },
      { key: 'pin', label: 'पिन कोड', maxLength: 10 },
      { key: 'email', label: 'ईमेल' },
      { key: 'office_hours_hi', label: 'कार्यालय समय (हिंदी)' },
      { key: 'office_hours_en', label: 'कार्यालय समय (English)' },
    ],
  },
  {
    title: 'विद्यालय के बारे में',
    fields: [
      { key: 'about_hi', label: 'परिचय (हिंदी)', type: 'textarea', rows: 8, help: 'नया अनुच्छेद शुरू करने के लिए एक खाली पंक्ति छोड़ें।' },
      { key: 'about_en', label: 'परिचय (English)', type: 'textarea', rows: 8 },
    ],
  },
  {
    title: 'प्रधानाध्यापक का संदेश',
    fields: [
      { key: 'principal_name', label: 'नाम (हिंदी)' },
      { key: 'principal_name_en', label: 'नाम English में', english: true },
      { key: 'principal_title', label: 'पद (हिंदी)' },
      { key: 'principal_title_en', label: 'पद English में', english: true },
      { key: 'principal_message_hi', label: 'संदेश (हिंदी)', type: 'textarea', rows: 5 },
      { key: 'principal_message_en', label: 'संदेश (English)', type: 'textarea', rows: 5, english: true },
      { key: 'principal_photo', label: 'फोटो', type: 'image' },
    ],
  },
]

function Rows({ title, help, rows, onChange, columns, blank, addLabel, max }) {
  const h = useH()
  const edit = (index, key, value) => onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)))
  return (
    <section className="a-card">
      <h2>{title}</h2>
      {help && <p className="a-help">{help}</p>}
      {rows.map((row, i) => (
        <div className="a-rowedit" key={i}>
          {columns.map((c) => (
            <input key={c.key} value={row[c.key] ?? ''} placeholder={c.label} aria-label={`${c.label} ${i + 1}`} maxLength={200} onChange={(e) => edit(i, c.key, e.target.value)} />
          ))}
          <button type="button" className="a-icon a-icon--danger" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label={h('यह पंक्ति हटाएँ')}><Trash2 size={17} aria-hidden="true" /></button>
        </div>
      ))}
      {rows.length < max && (
        <button type="button" className="a-btn a-btn--plain" onClick={() => onChange([...rows, { ...blank }])}><Plus size={16} aria-hidden="true" /> {addLabel}</button>
      )}
    </section>
  )
}

export default function SettingsPage() {
  const h = useH()
  const state = useLoad(() => api.get('/admin/settings'))
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useFlash()

  useEffect(() => {
    if (state.data) setForm({ phones: [], facts: [], ...state.data })
  }, [state.data])

  const set = (key) => (value) => setForm((old) => ({ ...old, [key]: value }))

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const body = {
        ...form,
        phones: form.phones.filter((p) => p.number?.trim()),
        facts: form.facts.filter((f) => f.label_hi?.trim() && f.value?.trim()),
      }
      setForm(await api.put('/admin/settings', body))
      setFlash('जानकारी सेव हो गई। वेबसाइट पर तुरंत दिखेगी।')
      window.scrollTo(0, 0)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (state.error) return <p className="a-error" role="alert">{state.error.message}</p>
  if (!form) return <p className="a-muted">{h`लोड हो रहा है…`}</p>

  return (
    <form onSubmit={save}>
      <div className="a-head">
        <div><h1>{h`विद्यालय की जानकारी`}</h1><p>{h`नाम, पता, फ़ोन नंबर और परिचय — जो वेबसाइट के हर पृष्ठ पर दिखता है। हर जानकारी हिंदी और English दोनों में भरें; English खाली छोड़ने पर वहाँ हिंदी ही दिखेगी।`}</p></div>
        <button className="a-btn" type="submit" disabled={saving}>{saving ? h('सेव हो रहा है…') : h('सेव करें')}</button>
      </div>
      {flash}
      {error && <p className="a-error" role="alert">{error}</p>}

      {GROUPS.slice(0, 2).map((group) => (
        <section className="a-card" key={group.title}>
          <h2>{h(group.title)}</h2>
          <div className="a-grid2">
            {group.fields.map((field) => <Input key={field.key} field={field} value={form[field.key]} onChange={set(field.key)} />)}
          </div>
        </section>
      ))}

      <Rows
        title={h('फ़ोन नंबर')}
        help={h('जैसे: प्रधानाध्यापक, कार्यालय, हेल्पलाइन। पहला नंबर वेबसाइट के सबसे ऊपर दिखता है।')}
        rows={form.phones}
        onChange={set('phones')}
        columns={[{ key: 'label', label: h('किसका नंबर (हिंदी)') }, { key: 'label_en', label: h('English में') }, { key: 'number', label: h('फ़ोन नंबर') }]}
        blank={{ label: '', label_en: '', number: '' }}
        addLabel={h('नंबर जोड़ें')}
        max={6}
      />

      {GROUPS.slice(2).map((group) => (
        <section className="a-card" key={group.title}>
          <h2>{h(group.title)}</h2>
          <div className="a-grid2">
            {group.fields.map((field) => <Input key={field.key} field={field} value={form[field.key]} onChange={set(field.key)} />)}
          </div>
        </section>
      ))}

      <Rows
        title={h('विद्यालय एक नज़र में')}
        help={h('छोटे तथ्य जो मुख्य पृष्ठ पर तालिका में दिखते हैं।')}
        rows={form.facts}
        onChange={set('facts')}
        columns={[{ key: 'label_hi', label: h('शीर्षक (हिंदी)') }, { key: 'value', label: h('जानकारी (हिंदी)') }, { key: 'label_en', label: h('शीर्षक (English)') }, { key: 'value_en', label: h('जानकारी (English)') }]}
        blank={{ label_hi: '', label_en: '', value: '', value_en: '' }}
        addLabel={h('तथ्य जोड़ें')}
        max={12}
      />

      <section className="a-card">
        <h2>{h`डेमो और क्रेडिट`}</h2>
        <Input field={{ key: 'demo_mode', type: 'checkbox', label: h('डेमो पट्टी दिखाएँ'), help: h('असली जानकारी भरने के बाद इसे बंद कर दें।') }} value={form.demo_mode} onChange={set('demo_mode')} />
        <div className="a-grid2">
          <Input field={{ key: 'demo_hint', label: h('परिणाम पृष्ठ पर डेमो संकेत (हिंदी)') }} value={form.demo_hint} onChange={set('demo_hint')} />
          <Input field={{ key: 'demo_hint_en', label: h('डेमो संकेत English में'), english: true }} value={form.demo_hint_en} onChange={set('demo_hint_en')} />
          <Input field={{ key: 'credit_name', label: h('वेबसाइट निर्माता का नाम') }} value={form.credit_name} onChange={set('credit_name')} />
          <Input field={{ key: 'credit_url', label: h('निर्माता की वेबसाइट (https://…)') }} value={form.credit_url} onChange={set('credit_url')} />
        </div>
      </section>

      {error && <p className="a-error" role="alert">{error}</p>}
      <div className="a-actions"><button className="a-btn" type="submit" disabled={saving}>{saving ? h('सेव हो रहा है…') : h('सेव करें')}</button></div>
    </form>
  )
}
