import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  Award, Bell, Building2, ClipboardList, ExternalLink, FileText, GalleryHorizontal, Images, KeyRound, Languages, LayoutDashboard, LogOut, Menu, School, Users, X,
} from 'lucide-react'
import '../styles/admin.css'
import { api, session } from '../lib/api.js'
import { useLoad } from '../lib/site.jsx'
import CrudPage from './CrudPage.jsx'
import { RESOURCES } from './resources.jsx'
import SettingsPage from './SettingsPage.jsx'
import { FormEditor, FormsList, Applications } from './FormsAdmin.jsx'
import { ExamDetail, ExamsList } from './ResultsAdmin.jsx'
import LanguagePage, { LanguageChooser } from './LanguagePage.jsx'
import { Input, useFlash } from './ui.jsx'
import { useH } from './words.js'

const MENU = [
  ['', LayoutDashboard, 'डैशबोर्ड'],
  ['settings', School, 'विद्यालय की जानकारी'],
  ['notices', Bell, 'सूचनाएँ'],
  ['slides', GalleryHorizontal, 'स्लाइडर फोटो'],
  ['teachers', Users, 'शिक्षक'],
  ['facilities', Building2, 'सुविधाएँ'],
  ['albums', Images, 'फोटो गैलरी'],
  ['toppers', Award, 'मेधावी छात्र'],
  ['forms', FileText, 'ऑनलाइन फ़ॉर्म'],
  ['results', ClipboardList, 'परीक्षा परिणाम'],
  ['password', KeyRound, 'पासवर्ड बदलें'],
  ['language', Languages, 'भाषा / Language'],
]

function Login({ onDone }) {
  const h = useH()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      onDone((await api.post('/auth/login', form)).token)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="a-login">
      <form onSubmit={submit}>
        <img src="/logo-192.webp" width="96" height="96" alt="" />
        <h1>{h`विद्यालय वेबसाइट — व्यवस्थापन`}</h1>
        <div className="a-field">
          <label htmlFor="l-user">{h`यूज़रनेम`}</label>
          <input id="l-user" value={form.username} autoComplete="username" autoCapitalize="none" required onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </div>
        <div className="a-field">
          <label htmlFor="l-pass">{h`पासवर्ड`}</label>
          <input id="l-pass" type="password" value={form.password} autoComplete="current-password" required maxLength={72} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        {error && <p className="a-error" role="alert">{error}</p>}
        <button className="a-btn" type="submit" disabled={busy}>{busy ? h('जाँच हो रही है…') : h('लॉगिन करें')}</button>
        <p><Link to="/">{h`वेबसाइट पर वापस जाएँ`}</Link></p>
        <LanguageChooser compact />
      </form>
    </div>
  )
}

function Dashboard() {
  const h = useH()
  const state = useLoad(() => api.get('/admin/stats'))
  const s = state.data
  const tiles = s
    ? [
        ['notices', h('सूचनाएँ'), s.notices],
        ['teachers', h('शिक्षक'), s.teachers],
        ['albums', h('गैलरी एल्बम'), s.albums],
        ['forms', h('ऑनलाइन फ़ॉर्म'), s.forms],
        ['forms', h('प्राप्त आवेदन'), s.submissions],
        ['results', h('अपलोड किए गए परिणाम'), s.results],
      ]
    : []
  return (
    <>
      <div className="a-head"><div><h1>{h`डैशबोर्ड`}</h1><p>{h`यहाँ से वेबसाइट की हर चीज़ बदली जा सकती है। बाईं ओर से विभाग चुनें।`}</p></div></div>
      {state.error && <p className="a-error" role="alert">{state.error.message}</p>}
      <ul className="a-tiles">
        {tiles.map(([to, label, value]) => (
          <li key={label}><Link to={`/admin/${to}`}><strong>{value}</strong><span>{label}</span></Link></li>
        ))}
      </ul>
      <div className="a-two">
        <section className="a-card">
          <h2>{h`रोज़ के काम`}</h2>
          <ul className="a-todo">
            <li><Link to="/admin/notices">{h`नई सूचना जोड़ें`}</Link> {h`— सूचना पट्ट पर तुरंत दिखेगी।`}</li>
            <li><Link to="/admin/albums">{h`कार्यक्रम की फोटो डालें`}</Link> {h`— मोबाइल से सीधे अपलोड करें।`}</li>
            <li><Link to="/admin/forms">{h`नया फ़ॉर्म बनाएँ`}</Link> {h`— बच्चे ऑनलाइन भरेंगे, सूची यहाँ मिलेगी।`}</li>
            <li><Link to="/admin/results">{h`परीक्षा परिणाम अपलोड करें`}</Link> {h`— Excel फ़ाइल से एक बार में।`}</li>
          </ul>
        </section>
        <section className="a-card">
          <h2>{h`हाल के आवेदन`}</h2>
          {s && s.recent_submissions.length === 0 && <p className="a-muted">{h`अभी कोई आवेदन नहीं आया है।`}</p>}
          <ul className="a-recent">
            {(s?.recent_submissions || []).map((sub) => (
              <li key={sub.id}>
                <Link to={`/admin/forms/${sub.form_id}/applications`}>{Object.values(sub.data)[0] || sub.ref}</Link>
                <span className="a-muted"> — {sub.ref}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}

function PasswordPage() {
  const h = useH()
  const blank = { current_password: '', new_password: '', again: '' }
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [flash, setFlash] = useFlash()
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (form.new_password !== form.again) return setError(h('नया पासवर्ड दोनों जगह एक जैसा लिखें।'))
    try {
      await api.post('/auth/change-password', { current_password: form.current_password, new_password: form.new_password })
      setForm(blank)
      setFlash('पासवर्ड बदल गया।')
    } catch (err) {
      setError(err.message)
    }
    return undefined
  }
  const field = (key, label, autoComplete) => (
    <Input field={{ key, label, type: 'password', required: true, autoComplete }} value={form[key]} onChange={(v) => setForm((f) => ({ ...f, [key]: v }))} />
  )
  return (
    <>
      <div className="a-head"><div><h1>{h`पासवर्ड बदलें`}</h1><p>{h`नया पासवर्ड कम से कम 8 अक्षरों का रखें और किसी को न बताएँ।`}</p></div></div>
      {flash}
      <form className="a-card a-form a-form--narrow" onSubmit={submit}>
        {field('current_password', h('मौजूदा पासवर्ड'), 'current-password')}
        {field('new_password', h('नया पासवर्ड'), 'new-password')}
        {field('again', h('नया पासवर्ड दोबारा'), 'new-password')}
        {error && <p className="a-error" role="alert">{error}</p>}
        <div className="a-actions"><button className="a-btn" type="submit">{h`पासवर्ड बदलें`}</button></div>
      </form>
    </>
  )
}

export default function AdminApp() {
  const h = useH()
  const [token, setToken] = useState(session.token)
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    document.title = h('व्यवस्थापन — विद्यालय वेबसाइट')
  }, [h])
  useEffect(() => {
    const onLogout = () => setToken(null)
    window.addEventListener('admin-logout', onLogout)
    return () => window.removeEventListener('admin-logout', onLogout)
  }, [])
  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo(0, 0)
  }, [location.pathname])

  if (!token) {
    return <Login onDone={(value) => { session.set(value); setToken(value) }} />
  }
  const logout = () => {
    session.set(null)
    setToken(null)
  }

  return (
    <div className="a-shell">
      <aside className={'a-side' + (menuOpen ? ' is-open' : '')}>
        <div className="a-side__brand">
          <img src="/logo-192.webp" width="44" height="44" alt="" />
          <span>{h`व्यवस्थापन`}</span>
          <button type="button" className="a-icon a-side__close" onClick={() => setMenuOpen(false)} aria-label={h('मेनू बंद करें')}><X size={20} aria-hidden="true" /></button>
        </div>
        <nav aria-label={h('व्यवस्थापन मेनू')}>
          {MENU.map(([to, Icon, label]) => (
            <NavLink key={to} to={to ? `/admin/${to}` : '/admin'} end={to === ''}><Icon size={18} aria-hidden="true" /> {h(label)}</NavLink>
          ))}
        </nav>
        <div className="a-side__foot">
          <a href="/" target="_blank" rel="noopener noreferrer"><ExternalLink size={18} aria-hidden="true" /> {h`वेबसाइट देखें`}</a>
          <button type="button" onClick={logout}><LogOut size={18} aria-hidden="true" /> {h`लॉगआउट`}</button>
        </div>
      </aside>
      <div className="a-main">
        <button type="button" className="a-menubtn" onClick={() => setMenuOpen(true)}><Menu size={20} aria-hidden="true" /> {h`मेनू`}</button>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="settings" element={<SettingsPage />} />
          {Object.keys(RESOURCES).map((key) => (
            <Route key={key} path={key} element={<CrudPage key={key} config={RESOURCES[key]} />} />
          ))}
          <Route path="forms" element={<FormsList />} />
          <Route path="forms/new" element={<FormEditor />} />
          <Route path="forms/:id" element={<FormEditor />} />
          <Route path="forms/:id/applications" element={<Applications />} />
          <Route path="results" element={<ExamsList />} />
          <Route path="results/:id" element={<ExamDetail />} />
          <Route path="password" element={<PasswordPage />} />
          <Route path="language" element={<LanguagePage />} />
          <Route path="*" element={<p className="a-empty">{h`यह पृष्ठ नहीं मिला।`} <Link to="/admin">{h`डैशबोर्ड पर जाएँ`}</Link></p>} />
        </Routes>
      </div>
    </div>
  )
}
