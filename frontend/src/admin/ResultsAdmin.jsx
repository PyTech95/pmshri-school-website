import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Award, Download, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react'
import { api, formatDate } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { useLoad } from '../lib/site.jsx'
import { Confirm, Input, Modal, useFlash } from './ui.jsx'
import { useH } from './words.js'

const EXAM_FIELDS = [
  { key: 'name', label: 'परीक्षा का नाम (हिंदी)', required: true, placeholder: 'जैसे: अर्धवार्षिक परीक्षा' },
  { key: 'name_en', label: 'परीक्षा का नाम English में', placeholder: 'Half-yearly examination', english: true },
  { key: 'class_name', label: 'कक्षा', required: true, maxLength: 40, placeholder: 'जैसे: 10' },
  { key: 'session', label: 'सत्र', required: true, maxLength: 20, placeholder: 'जैसे: 2026-27' },
  { key: 'pass_percent', label: 'हर विषय में उत्तीर्ण होने के लिए न्यूनतम प्रतिशत', type: 'number', min: 0, max: 100, step: 'any' },
  { key: 'published', label: 'परिणाम वेबसाइट पर जारी करें', type: 'checkbox', help: 'जब तक यह बंद है, छात्र परिणाम नहीं देख सकते।' },
  { key: 'show_rank', label: 'अंक-पत्र पर कक्षा में स्थान दिखाएँ', type: 'checkbox' },
]
const examBody = (e) => ({ name: e.name, name_en: e.name_en || '', class_name: e.class_name, session: e.session, published: !!e.published, show_rank: !!e.show_rank, pass_percent: Number(e.pass_percent) || 0 })

function ExamForm({ exam, onClose, onSaved }) {
  const h = useH()
  const [form, setForm] = useState(exam)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (form.id) await api.put(`/admin/exams/${form.id}`, examBody(form))
      else await api.post('/admin/exams', examBody(form))
      onSaved()
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }
  return (
    <Modal title={form.id ? h('परीक्षा में बदलाव') : h('नई परीक्षा')} onClose={onClose}>
      <form className="a-form" onSubmit={save}>
        {EXAM_FIELDS.map((field) => <Input key={field.key} field={field} value={form[field.key]} onChange={(v) => setForm((old) => ({ ...old, [field.key]: v }))} />)}
        {error && <p className="a-error" role="alert">{error}</p>}
        <div className="a-actions">
          <button className="a-btn" type="submit" disabled={saving}>{saving ? h('सेव हो रहा है…') : h('सेव करें')}</button>
          <button type="button" className="a-btn a-btn--plain" onClick={onClose}>{h`रद्द करें`}</button>
        </div>
      </form>
    </Modal>
  )
}

export function ExamsList() {
  const h = useH()
  const state = useLoad(() => api.get('/admin/exams'))
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [flash, setFlash] = useFlash()
  const { tx } = useLang()
  const exams = state.data || []

  const toggle = async (exam) => {
    try {
      await api.put(`/admin/exams/${exam.id}`, examBody({ ...exam, published: !exam.published }))
      setFlash(exam.published ? h('परिणाम वेबसाइट से हटा लिया गया।') : h('परिणाम वेबसाइट पर जारी हो गया।'))
      state.reload()
    } catch (err) {
      setFlash(err.message)
    }
  }
  const remove = async () => {
    await api.del(`/admin/exams/${removing.id}`)
    setRemoving(null)
    setFlash('परीक्षा हटा दी गई।')
    state.reload()
  }

  return (
    <>
      <div className="a-head">
        <div><h1>{h`परीक्षा परिणाम`}</h1><p>{h`पहले परीक्षा बनाइए, फिर उसमें Excel से परिणाम अपलोड कीजिए। जारी करने पर छात्र रोल नंबर और जन्म तिथि से अंक-पत्र देख पाएँगे।`}</p></div>
        <button type="button" className="a-btn" onClick={() => setEditing({ name: '', name_en: '', class_name: '', session: '', published: false, show_rank: false, pass_percent: 33 })}>
          <Plus size={18} aria-hidden="true" /> {h`नई परीक्षा बनाएँ`}
        </button>
      </div>
      {flash}
      {state.error && <p className="a-error" role="alert">{state.error.message}</p>}
      {state.loading && !state.data ? (
        <p className="a-muted">{h`लोड हो रहा है…`}</p>
      ) : exams.length === 0 ? (
        <p className="a-empty">{h`अभी कोई परीक्षा नहीं बनी है।`}</p>
      ) : (
        <div className="a-tablewrap">
          <table className="a-table">
            <thead>
              <tr><th scope="col">{h`परीक्षा`}</th><th scope="col">{h`कक्षा`}</th><th scope="col">{h`सत्र`}</th><th scope="col">{h`परिणाम`}</th><th scope="col">{h`वेबसाइट पर`}</th><th scope="col"><span className="a-sr">{h`कार्य`}</span></th></tr>
            </thead>
            <tbody>
              {exams.map((exam) => (
                <tr key={exam.id}>
                  <td><Link to={`/admin/results/${exam.id}`}><strong>{tx(exam, 'name')}</strong></Link></td>
                  <td>{exam.class_name}</td>
                  <td className="a-nowrap">{exam.session}</td>
                  <td><Link to={`/admin/results/${exam.id}`}>{h`${exam.results} छात्र — खोलें`}</Link></td>
                  <td>
                    <button type="button" className={'a-pill a-pill--btn' + (exam.published ? ' a-pill--on' : '')} onClick={() => toggle(exam)} aria-pressed={exam.published}>
                      {exam.published ? h('जारी है') : h('जारी नहीं')}
                    </button>
                  </td>
                  <td className="a-rowactions">
                    <button type="button" className="a-icon" onClick={() => setEditing(exam)} aria-label={h`बदलें: ${tx(exam, 'name')}`}><Pencil size={17} aria-hidden="true" /></button>
                    <button type="button" className="a-icon a-icon--danger" onClick={() => setRemoving(exam)} aria-label={h`हटाएँ: ${tx(exam, 'name')}`}><Trash2 size={17} aria-hidden="true" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <ExamForm exam={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setFlash('सेव हो गया।'); state.reload() }} />}
      {removing && (
        <Confirm title={h('परीक्षा हटाना पक्का है?')} body={h`“${tx(removing, 'name')} (कक्षा ${removing.class_name})” और इसके ${removing.results} छात्रों के परिणाम हमेशा के लिए हट जाएँगे।`} onYes={remove} onNo={() => setRemoving(null)} />
      )}
    </>
  )
}

/** Excel upload in two steps: check the file first, then save. */
function ImportBox({ examId, onDone }) {
  const h = useH()
  const input = useRef(null)
  const [file, setFile] = useState(null)
  const [report, setReport] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const check = async (event) => {
    const picked = event.target.files?.[0]
    event.target.value = ''
    if (!picked) return
    setFile(picked)
    setReport(null)
    setError('')
    setBusy(h('फ़ाइल जाँची जा रही है…'))
    try {
      setReport(await api.upload(picked, `/admin/exams/${examId}/import?dry_run=true`))
    } catch (err) {
      setError(err.message)
      setFile(null)
    } finally {
      setBusy('')
    }
  }
  const save = async () => {
    setBusy(h('परिणाम सेव हो रहे हैं…'))
    setError('')
    try {
      const done = await api.upload(file, `/admin/exams/${examId}/import`)
      setFile(null)
      setReport(null)
      onDone(h`${done.saved} छात्रों का परिणाम सेव हो गया।`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="a-card">
      <h2>{h`Excel से परिणाम अपलोड करें`}</h2>
      <ol className="a-steps">
        <li>
          {h`नमूना फ़ाइल डाउनलोड करें और उसी में सभी छात्रों के अंक भरें।`}{' '}
          <button type="button" className="a-btn a-btn--plain" onClick={() => api.download('/admin/exams/template.xlsx', 'result-template.xlsx').catch((err) => setError(err.message))}>
            <Download size={16} aria-hidden="true" /> {h`नमूना Excel फ़ाइल`}
          </button>
        </li>
        <li>
          {h`भरी हुई फ़ाइल यहाँ चुनें। सेव करने से पहले जाँच दिखेगी।`}{' '}
          <input ref={input} type="file" accept=".xlsx,.csv" hidden onChange={check} />
          <button type="button" className="a-btn" onClick={() => input.current.click()} disabled={!!busy}><Upload size={16} aria-hidden="true" /> {h`Excel / CSV फ़ाइल चुनें`}</button>
        </li>
      </ol>
      {busy && <p className="a-muted" role="status">{busy}</p>}
      {error && <p className="a-error" role="alert">{error}</p>}
      {report && (
        <div className="a-report">
          <p>
            <strong>{file?.name}</strong>: <span className="a-good">{h`${report.valid} छात्रों का परिणाम सही है`}</span>
            {report.error_count > 0 && <>, <span className="a-bad">{h`${report.error_count} पंक्तियों में गलती है`}</span></>}
            {'. '}{h`विषय: ${report.subjects.join(', ')}`}
          </p>
          {report.error_count > 0 && (
            <>
              <p>{h`गलत पंक्तियाँ सेव नहीं होंगी। Excel में ठीक करके दोबारा अपलोड करें, या अभी सिर्फ़ सही पंक्तियाँ सेव करें।`}</p>
              <ul>
                {report.errors.map((e) => <li key={e.row}>{h`पंक्ति ${e.row}`}: {e.message}</li>)}
              </ul>
            </>
          )}
          <div className="a-actions">
            {report.valid > 0 && <button type="button" className="a-btn" onClick={save} disabled={!!busy}>{h`${report.valid} परिणाम सेव करें`}</button>}
            <button type="button" className="a-btn a-btn--plain" onClick={() => { setReport(null); setFile(null) }}>{h`रद्द करें`}</button>
          </div>
        </div>
      )}
    </section>
  )
}

function ResultForm({ examId, result, subjects, onClose, onSaved }) {
  const h = useH()
  const blankMarks = subjects.length ? subjects.map((s) => ({ subject: s.subject, max: s.max, obtained: '', absent: false })) : [{ subject: '', max: 100, obtained: '', absent: false }]
  const [form, setForm] = useState(
    result
      ? { ...result, marks: result.marks.map((m) => ({ ...m, obtained: m.obtained ?? '' })) }
      : { roll_no: '', admission_no: '', name: '', name_en: '', father_name: '', father_name_en: '', dob: '', section: '', marks: blankMarks },
  )
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (key) => (value) => setForm((old) => ({ ...old, [key]: value }))
  const setMark = (index, patch) => setForm((old) => ({ ...old, marks: old.marks.map((m, i) => (i === index ? { ...m, ...patch } : m)) }))

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post(`/admin/exams/${examId}/results`, {
        roll_no: form.roll_no, admission_no: form.admission_no || '', name: form.name, name_en: form.name_en || '',
        father_name: form.father_name || '', father_name_en: form.father_name_en || '', dob: form.dob, section: form.section || '',
        marks: form.marks.map((m) => ({ subject: m.subject, max: Number(m.max) || 100, absent: !!m.absent, obtained: m.absent || m.obtained === '' ? null : Number(m.obtained) })),
      })
      onSaved()
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <Modal title={result ? h('परिणाम में बदलाव') : h('एक छात्र का परिणाम जोड़ें')} onClose={onClose} wide>
      <form className="a-form" onSubmit={save}>
        <div className="a-grid2">
          <Input field={{ key: 'roll_no', label: h('रोल नंबर'), required: true, maxLength: 30 }} value={form.roll_no} onChange={set('roll_no')} />
          <Input field={{ key: 'admission_no', label: h('प्रवेश संख्या'), maxLength: 30 }} value={form.admission_no} onChange={set('admission_no')} />
          <Input field={{ key: 'name', label: h('छात्र/छात्रा का नाम (हिंदी)'), required: true, maxLength: 120 }} value={form.name} onChange={set('name')} />
          <Input field={{ key: 'name_en', label: h('नाम English में'), maxLength: 120, english: true }} value={form.name_en} onChange={set('name_en')} />
          <Input field={{ key: 'father_name', label: h('पिता का नाम (हिंदी)') }} value={form.father_name} onChange={set('father_name')} />
          <Input field={{ key: 'father_name_en', label: h('पिता का नाम English में'), english: true }} value={form.father_name_en} onChange={set('father_name_en')} />
          <Input field={{ key: 'dob', label: h('जन्म तिथि'), type: 'date', required: true }} value={form.dob} onChange={set('dob')} />
          <Input field={{ key: 'section', label: h('वर्ग'), maxLength: 20 }} value={form.section} onChange={set('section')} />
        </div>
        <h3>{h`विषयवार अंक`}</h3>
        <div className="a-marks">
          <div className="a-marks__head"><span>{h`विषय`}</span><span>{h`पूर्णांक`}</span><span>{h`प्राप्तांक`}</span><span>{h`अनुपस्थित`}</span><span /></div>
          {form.marks.map((m, i) => (
            <div key={i}>
              <input value={m.subject} required maxLength={80} aria-label={h`विषय ${i + 1}`} onChange={(e) => setMark(i, { subject: e.target.value })} />
              <input type="number" value={m.max} min={1} max={1000} required aria-label={h`${m.subject || h('विषय')} पूर्णांक`} onChange={(e) => setMark(i, { max: e.target.value })} />
              <input type="number" value={m.absent ? '' : m.obtained} min={0} max={m.max} step="any" disabled={m.absent} required={!m.absent} aria-label={h`${m.subject || h('विषय')} प्राप्तांक`} onChange={(e) => setMark(i, { obtained: e.target.value })} />
              <input type="checkbox" checked={m.absent} aria-label={h`${m.subject || h('विषय')} में अनुपस्थित`} onChange={(e) => setMark(i, { absent: e.target.checked })} />
              <button type="button" className="a-icon a-icon--danger" disabled={form.marks.length === 1} onClick={() => setForm((old) => ({ ...old, marks: old.marks.filter((_, j) => j !== i) }))} aria-label={h('विषय हटाएँ')}><Trash2 size={16} aria-hidden="true" /></button>
            </div>
          ))}
        </div>
        {form.marks.length < 20 && (
          <button type="button" className="a-btn a-btn--plain" onClick={() => setForm((old) => ({ ...old, marks: [...old.marks, { subject: '', max: 100, obtained: '', absent: false }] }))}><Plus size={16} aria-hidden="true" /> {h`विषय जोड़ें`}</button>
        )}
        {error && <p className="a-error" role="alert">{error}</p>}
        <div className="a-actions">
          <button className="a-btn" type="submit" disabled={saving}>{saving ? h('सेव हो रहा है…') : h('सेव करें')}</button>
          <button type="button" className="a-btn a-btn--plain" onClick={onClose}>{h`रद्द करें`}</button>
        </div>
      </form>
    </Modal>
  )
}

const PAGE = 50

export function ExamDetail() {
  const h = useH()
  const { id } = useParams()
  const exam = useLoad(() => api.get(`/admin/exams/${id}`), [id])
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new, object = edit
  const [removing, setRemoving] = useState(null)
  const [flash, setFlash] = useFlash()
  const { lang, tx, division } = useLang()

  const load = (skip, q = search) =>
    api
      .get(`/admin/exams/${id}/results?skip=${skip}&limit=${PAGE}&q=${encodeURIComponent(q)}`)
      .then((res) => {
        setTotal(res.total)
        setRows((old) => (skip === 0 ? res.items : [...old, ...res.items]))
      })
      .catch((err) => setError(err.message))

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(0) }, [id, search])

  const refresh = (message) => {
    setFlash(message)
    exam.reload()
    load(0)
  }
  const remove = async () => {
    await api.del(`/admin/results/${removing.id}`)
    setRemoving(null)
    refresh('परिणाम हटा दिया गया।')
  }
  const makeToppers = async () => {
    try {
      const res = await api.post(`/admin/exams/${id}/make-toppers?count=3`)
      setFlash(res.added ? h`${res.added} छात्र “मेधावी छात्र” सूची में जुड़ गए। वहाँ जाकर फोटो लगा दें।` : h('ये छात्र सूची में पहले से हैं।'))
    } catch (err) {
      setError(err.message)
    }
  }

  if (exam.error) return <p className="a-error" role="alert">{exam.error.message}</p>
  if (!exam.data) return <p className="a-muted">{h`लोड हो रहा है…`}</p>
  const subjects = rows[0]?.marks.map((m) => ({ subject: m.subject, max: m.max })) || []

  return (
    <>
      <div className="a-head">
        <div>
          <Link to="/admin/results">{h`‹ सभी परीक्षाएँ`}</Link>
          <h1>{tx(exam.data, 'name')} — {h`कक्षा ${exam.data.class_name}`}</h1>
          <p>
            {h`सत्र ${exam.data.session}, ${exam.data.results} छात्रों के परिणाम।`}{' '}
            <span className={'a-pill' + (exam.data.published ? ' a-pill--on' : '')}>{exam.data.published ? h('वेबसाइट पर जारी है') : h('अभी जारी नहीं')}</span>
          </p>
        </div>
        <button type="button" className="a-btn a-btn--plain" onClick={() => setEditing(null)}><Plus size={18} aria-hidden="true" /> {h`एक छात्र जोड़ें`}</button>
      </div>
      {flash}
      {error && <p className="a-error" role="alert">{error}</p>}

      <ImportBox examId={id} onDone={refresh} />

      <section className="a-card">
        <div className="a-cardhead">
          <h2>{h`छात्रों के परिणाम`}</h2>
          <form className="a-search" onSubmit={(e) => { e.preventDefault(); setSearch(query.trim()) }} role="search">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={h('रोल नंबर या नाम')} aria-label={h('रोल नंबर या नाम से खोजें')} maxLength={60} />
            <button className="a-btn a-btn--plain" type="submit"><Search size={16} aria-hidden="true" /> {h`खोजें`}</button>
          </form>
          {exam.data.results > 0 && (
            <button type="button" className="a-btn a-btn--plain" onClick={makeToppers}><Award size={16} aria-hidden="true" /> {h`पहले 3 को मेधावी सूची में जोड़ें`}</button>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="a-empty">{search ? h('इस खोज से कोई छात्र नहीं मिला।') : h('अभी कोई परिणाम नहीं है। ऊपर Excel फ़ाइल अपलोड करें।')}</p>
        ) : (
          <div className="a-tablewrap">
            <table className="a-table">
              <thead>
                <tr><th scope="col">{h`रोल नं.`}</th><th scope="col">{h`नाम`}</th><th scope="col">{h`जन्म तिथि`}</th><th scope="col" className="a-num">{h`कुल`}</th><th scope="col" className="a-num">%</th><th scope="col">{h`परिणाम`}</th><th scope="col" className="a-num">{h`स्थान`}</th><th scope="col"><span className="a-sr">{h`कार्य`}</span></th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.roll_no}</td>
                    <td><strong>{tx(r, 'name')}</strong>{r.father_name && <><br /><span className="a-muted">{tx(r, 'father_name')}</span></>}</td>
                    <td className="a-nowrap">{formatDate(r.dob, lang, { day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                    <td className="a-num">{r.total} / {r.max_total}</td>
                    <td className="a-num">{r.percentage}</td>
                    <td><span className={'a-pill' + (r.status === 'PASS' ? ' a-pill--on' : ' a-pill--hot')}>{r.status === 'PASS' ? division(r.division) || h('उत्तीर्ण') : h('अनुत्तीर्ण')}</span></td>
                    <td className="a-num">{r.rank}</td>
                    <td className="a-rowactions">
                      <button type="button" className="a-icon" onClick={() => setEditing(r)} aria-label={h`बदलें: ${tx(r, 'name')}`}><Pencil size={17} aria-hidden="true" /></button>
                      <button type="button" className="a-icon a-icon--danger" onClick={() => setRemoving(r)} aria-label={h`हटाएँ: ${tx(r, 'name')}`}><Trash2 size={17} aria-hidden="true" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length < total && <button type="button" className="a-btn a-btn--plain" onClick={() => load(rows.length)}>{h`और छात्र दिखाएँ (${total - rows.length} बाकी)`}</button>}
      </section>

      {editing !== undefined && (
        <ResultForm examId={id} result={editing} subjects={subjects} onClose={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); refresh('परिणाम सेव हो गया।') }} />
      )}
      {removing && <Confirm title={h('परिणाम हटाना पक्का है?')} body={h`${tx(removing, 'name')} (रोल नं. ${removing.roll_no}) का परिणाम हट जाएगा।`} onYes={remove} onNo={() => setRemoving(null)} />}
    </>
  )
}
