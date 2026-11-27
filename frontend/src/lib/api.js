// Small wrapper around fetch for the Python API.

const TOKEN_KEY = 'school_admin_token'

export const session = {
  get token() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token)
      else localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* private mode: stay logged in for this tab only */
    }
  },
}

// Every request tells the server which language is chosen, so that messages such as
// "no result found" or "wrong password" come back in the language of the screen.
let language = 'hi'
export function setApiLanguage(lang) {
  language = lang === 'en' ? 'en' : 'hi'
}

const FALLBACK = {
  hi: {
    offline: 'सर्वर से संपर्क नहीं हो पाया। इंटरनेट जाँचकर दोबारा कोशिश करें।',
    invalid: 'जानकारी अधूरी या गलत है',
    tooBig: 'फ़ाइल बहुत बड़ी है।',
    unknown: 'कुछ गड़बड़ी हुई। दोबारा कोशिश करें।',
  },
  en: {
    offline: 'Could not reach the server. Check your internet and try again.',
    invalid: 'Some details are missing or wrong',
    tooBig: 'The file is too large.',
    unknown: 'Something went wrong. Please try again.',
  },
}

export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message)
    this.status = status
    this.detail = detail
  }
}

function messageFrom(detail, status) {
  if (typeof detail === 'string') return detail
  if (detail && typeof detail === 'object' && !Array.isArray(detail) && detail.message) return detail.message
  if (Array.isArray(detail) && detail.length) {
    const first = detail[0]
    const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : ''
    return `${FALLBACK[language].invalid} (${field}: ${first.msg})`
  }
  if (status === 413) return FALLBACK[language].tooBig
  return FALLBACK[language].unknown
}

async function request(method, path, body, { blob = false } = {}) {
  const needsLogin = path.startsWith('/admin') || path.startsWith('/auth')
  const headers = { 'X-Lang': language }
  if (needsLogin && session.token) headers.Authorization = `Bearer ${session.token}`

  let payload
  if (body instanceof FormData) payload = body
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch('/api' + path, { method, headers, body: payload })
  } catch {
    throw new ApiError(FALLBACK[language].offline, 0)
  }

  if (res.status === 401 && path.startsWith('/admin')) {
    session.set(null)
    window.dispatchEvent(new Event('admin-logout'))
  }
  if (!res.ok) {
    let detail
    try {
      detail = (await res.json()).detail
    } catch {
      /* not JSON */
    }
    throw new ApiError(messageFrom(detail, res.status), res.status, detail)
  }
  return blob ? res.blob() : res.json()
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  del: (path) => request('DELETE', path),
  upload(file, path = '/admin/upload') {
    const data = new FormData()
    data.append('file', file)
    return request('POST', path, data)
  },
  async download(path, filename) {
    const blob = await request('GET', path, undefined, { blob: true })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  },
}

export function formatDate(iso, lang = 'hi', options) {
  if (!iso) return ''
  const date = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', options || { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}
