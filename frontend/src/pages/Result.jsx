import { useCallback, useEffect, useState } from 'react'
import { Printer, RefreshCw } from 'lucide-react'
import { api, formatDate } from '../lib/api.js'
import { useLang } from '../lib/i18n.jsx'
import { Loader, useLoad, useSite } from '../lib/site.jsx'
import { PageHead } from '../components/Layout.jsx'

function Marksheet({ result, onReset }) {
  const { t, tx, lang, pick, division, subject } = useLang()
  const { site } = useSite()
  const passed = result.status === 'PASS'
  return (
    <article className="marksheet" aria-label={t('marksheet')}>
      <header>
        <img src="/logo-192.webp" width="76" height="76" alt="" />
        <div>
          <p className="marksheet__school">{pick(site, 'name')}</p>
          <p>{pick(site, 'place')}</p>
          <h2>{tx(result.exam, 'name')} — {t('classLabel')} {result.exam.class_name}, {t('session')} {result.exam.session}</h2>
        </div>
      </header>

      <dl className="marksheet__who">
        <div><dt>{t('studentName')}</dt><dd>{tx(result, 'name')}</dd></div>
        {result.father_name && <div><dt>{t('fatherName')}</dt><dd>{tx(result, 'father_name')}</dd></div>}
        <div><dt>{t('rollNo')}</dt><dd>{result.roll_no}</dd></div>
        {result.admission_no && <div><dt>{t('admissionNo')}</dt><dd>{result.admission_no}</dd></div>}
        <div><dt>{t('dob')}</dt><dd>{formatDate(result.dob, lang)}</dd></div>
        {result.section && <div><dt>{t('section')}</dt><dd>{result.section}</dd></div>}
      </dl>

      <div className="tablewrap">
        <table className="marks">
          <thead>
            <tr><th scope="col">{t('subjectCol')}</th><th scope="col" className="num">{t('maxMarks')}</th><th scope="col" className="num">{t('obtained')}</th></tr>
          </thead>
          <tbody>
            {result.marks.map((m) => (
              <tr key={m.subject}>
                <th scope="row">{subject(m.subject)}</th>
                <td className="num">{m.max}</td>
                <td className="num">{m.absent ? t('absent') : m.obtained}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><th scope="row">{t('total')}</th><td className="num">{result.max_total}</td><td className="num">{result.total}</td></tr>
          </tfoot>
        </table>
      </div>

      <dl className="marksheet__verdict">
        <div><dt>{t('percentage')}</dt><dd>{result.percentage}%</dd></div>
        <div><dt>{t('resultLabel')}</dt><dd className={passed ? 'is-pass' : 'is-fail'}>{passed ? t('pass') : t('fail')}</dd></div>
        {result.division && <div><dt>{t('division')}</dt><dd>{division(result.division)}</dd></div>}
        {result.rank && passed && <div><dt>{t('rankInClass')}</dt><dd>{result.rank}</dd></div>}
      </dl>

      <p className="marksheet__note">{t('marksheetNote')}</p>
      <p className="marksheet__actions no-print">
        <button type="button" className="btn" onClick={() => window.print()}><Printer size={18} aria-hidden="true" /> {t('print')}</button>
        <button type="button" className="btn btn--ghost" onClick={onReset}>{t('searchAgain')}</button>
      </p>
    </article>
  )
}

export default function Result() {
  const { t, tx } = useLang()
  const { site } = useSite()
  const exams = useLoad(() => api.get('/public/exams'))
  const [form, setForm] = useState({ exam_id: '', id_type: 'roll_no', id_value: '', dob: '', captcha_answer: '' })
  const [captcha, setCaptcha] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const loadCaptcha = useCallback(() => {
    setForm((f) => ({ ...f, captcha_answer: '' }))
    api.get('/public/captcha').then(setCaptcha).catch(() => setCaptcha(null))
  }, [])
  useEffect(loadCaptcha, [loadCaptcha])

  useEffect(() => {
    if (exams.data?.length && !form.exam_id) setForm((f) => ({ ...f, exam_id: exams.data[0].id }))
  }, [exams.data, form.exam_id])

  const submit = async (event) => {
    event.preventDefault()
    if (!captcha) return loadCaptcha()
    setBusy(true)
    setError('')
    try {
      setResult(await api.post('/public/results/lookup', { ...form, captcha_token: captcha.token }))
      window.scrollTo(0, 0)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      loadCaptcha() // every picture works only once
    }
  }

  return (
    <>
      <div className={result ? 'no-print' : ''}>
        <PageHead title={t('results')} lead={t('resultsLead')} />
      </div>
      <section className="band">
        <div className="wrap wrap--narrow">
          {result ? (
            <Marksheet result={result} onReset={() => setResult(null)} />
          ) : (
            <Loader state={exams}>
              {(list) =>
                list.length === 0 ? (
                  <p className="status">{t('noExams')}</p>
                ) : (
                  <form className="sheet" onSubmit={submit}>
                    {site?.demo_mode && tx(site, 'demo_hint') && <p className="hint">{tx(site, 'demo_hint')}</p>}
                    <div className="field">
                      <label htmlFor="r-exam">{t('exam')}</label>
                      <select id="r-exam" value={form.exam_id} onChange={set('exam_id')} required>
                        {list.map((e) => (
                          <option key={e.id} value={e.id}>{tx(e, 'name')} — {t('classLabel')} {e.class_name} ({e.session})</option>
                        ))}
                      </select>
                    </div>
                    <fieldset className="field">
                      <legend>{t('searchBy')}</legend>
                      <div className="choices">
                        <label><input type="radio" name="id_type" value="roll_no" checked={form.id_type === 'roll_no'} onChange={set('id_type')} /> {t('rollNo')}</label>
                        <label><input type="radio" name="id_type" value="admission_no" checked={form.id_type === 'admission_no'} onChange={set('id_type')} /> {t('admissionNo')}</label>
                      </div>
                    </fieldset>
                    <div className="field-row">
                      <div className="field">
                        <label htmlFor="r-id">{form.id_type === 'roll_no' ? t('rollNo') : t('admissionNo')}</label>
                        <input id="r-id" value={form.id_value} onChange={set('id_value')} required maxLength={30} autoComplete="off" inputMode={form.id_type === 'roll_no' ? 'numeric' : 'text'} />
                      </div>
                      <div className="field">
                        <label htmlFor="r-dob">{t('dob')}</label>
                        <input id="r-dob" type="date" value={form.dob} onChange={set('dob')} required max={new Date().toISOString().slice(0, 10)} />
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="r-cap">{t('captchaLabel')}</label>
                      <div className="captcha">
                        {captcha ? <img src={captcha.image} width="190" height="64" alt="" /> : <span className="captcha__blank" />}
                        <button type="button" className="btn btn--ghost" onClick={loadCaptcha}><RefreshCw size={16} aria-hidden="true" /> {t('newCaptcha')}</button>
                      </div>
                      <input id="r-cap" value={form.captcha_answer} onChange={set('captcha_answer')} required maxLength={8} autoComplete="off" autoCapitalize="characters" spellCheck="false" className="captcha__input" />
                    </div>
                    {error && <p className="status status--error" role="alert">{error}</p>}
                    <button className="btn" type="submit" disabled={busy}>{busy ? t('searching') : t('showResult')}</button>
                  </form>
                )
              }
            </Loader>
          )}
        </div>
      </section>
    </>
  )
}
