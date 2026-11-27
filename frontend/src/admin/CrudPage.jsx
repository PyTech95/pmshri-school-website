import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { useLoad } from '../lib/site.jsx'
import { Confirm, Input, Modal, useFlash } from './ui.jsx'
import { useH } from './words.js'

/** Number inputs give strings; send real numbers (or null when left empty). */
function clean(fields, item) {
  const out = { ...item }
  for (const field of fields) {
    if (field.type === 'number') {
      const raw = out[field.key]
      out[field.key] = raw === '' || raw === null || raw === undefined ? (field.optional ? null : 0) : Number(raw)
    }
  }
  delete out.id
  delete out.created_at
  return out
}

/** A list with add / edit / delete, described by a config object (see resources.jsx). */
export default function CrudPage({ config }) {
  const h = useH()
  const { resource, title, intro, addLabel, columns, fields, blank } = config
  const state = useLoad(() => api.get(`/admin/${resource}`), [resource])
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [flash, setFlash] = useFlash()
  const { lang } = useLang()

  const open = (item) => {
    setError('')
    setEditing(item ? { ...item } : { ...blank() })
  }

  const save = async (event) => {
    event.preventDefault()
    const missing = fields.find((f) => f.required && f.type === 'image' && !editing[f.key])
    if (missing) return setError(h`${h(missing.label)} चुनना ज़रूरी है।`)
    setSaving(true)
    setError('')
    try {
      const body = clean(fields, editing)
      if (editing.id) await api.put(`/admin/${resource}/${editing.id}`, body)
      else await api.post(`/admin/${resource}`, body)
      setEditing(null)
      setFlash('सेव हो गया।')
      state.reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    await api.del(`/admin/${resource}/${removing.id}`)
    setRemoving(null)
    setFlash('हटा दिया गया।')
    state.reload()
  }

  const items = state.data || []
  return (
    <>
      <div className="a-head">
        <div>
          <h1>{h(title)}</h1>
          {intro && <p>{h(intro)}</p>}
        </div>
        <button type="button" className="a-btn" onClick={() => open(null)}><Plus size={18} aria-hidden="true" /> {h(addLabel)}</button>
      </div>
      {flash}
      {state.error && <p className="a-error" role="alert">{state.error.message}</p>}
      {state.loading && !state.data ? (
        <p className="a-muted">{h`लोड हो रहा है…`}</p>
      ) : items.length === 0 ? (
        <p className="a-empty">{h`अभी कुछ नहीं जोड़ा गया है। ऊपर “${h(addLabel)}” दबाकर शुरू करें।`}</p>
      ) : (
        <div className="a-tablewrap">
          <table className="a-table">
            <thead>
              <tr>
                {columns.map((c) => <th key={c.label} scope="col">{h(c.label)}</th>)}
                <th scope="col"><span className="a-sr">{h`कार्य`}</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  {columns.map((c) => <td key={c.label} className={c.className}>{c.render(item, h, lang)}</td>)}
                  <td className="a-rowactions">
                    <button type="button" className="a-icon" onClick={() => open(item)} aria-label={h`बदलें: ${h(config.nameOf(item, lang))}`}><Pencil size={17} aria-hidden="true" /></button>
                    <button type="button" className="a-icon a-icon--danger" onClick={() => setRemoving(item)} aria-label={h`हटाएँ: ${h(config.nameOf(item, lang))}`}><Trash2 size={17} aria-hidden="true" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal title={editing.id ? h('बदलाव करें') : h(addLabel)} onClose={() => setEditing(null)} wide={config.wide}>
          <form onSubmit={save} className={'a-form' + (config.wide ? ' a-form--pairs' : '')}>
            {fields.some((f) => f.english) && <p className="a-note">{h`“English में” वाले खाने भरना ज़रूरी नहीं है। खाली छोड़ने पर English में वेबसाइट देखने वाले को हिंदी वाला ही दिखेगा।`}</p>}
            {fields.map((field) => (
              <div key={field.key} className={field.full || ['photos', 'file'].includes(field.type) ? 'a-span' : undefined}>
                <Input field={field} value={editing[field.key]} onChange={(v) => setEditing((old) => ({ ...old, [field.key]: v }))} />
              </div>
            ))}
            {error && <p className="a-error" role="alert">{error}</p>}
            <div className="a-actions">
              <button type="submit" className="a-btn" disabled={saving}>{saving ? h('सेव हो रहा है…') : h('सेव करें')}</button>
              <button type="button" className="a-btn a-btn--plain" onClick={() => setEditing(null)}>{h`रद्द करें`}</button>
            </div>
          </form>
        </Modal>
      )}
      {removing && (
        <Confirm title={h('हटाना पक्का है?')} body={h`“${h(config.nameOf(removing, lang))}” वेबसाइट से हट जाएगा। यह वापस नहीं आएगा।`} onYes={remove} onNo={() => setRemoving(null)} />
      )}
    </>
  )
}
