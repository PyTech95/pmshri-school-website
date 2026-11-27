import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from './api.js'
import { useLang } from './i18n.jsx'

/** Load something from the API and keep track of loading / error state. */
export function useLoad(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    loader()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { ...state, reload }
}

const SiteContext = createContext({ site: null })

export function SiteProvider({ children }) {
  const { data, error, loading, reload } = useLoad(() => api.get('/public/site'))
  return <SiteContext.Provider value={{ site: data, error, loading, reload }}>{children}</SiteContext.Provider>
}

export const useSite = () => useContext(SiteContext)

/** Shows a loading line, an error with a retry button, or the page content. */
export function Loader({ state, children }) {
  const { t } = useLang()
  if (state.loading && !state.data) return <p className="status" role="status">{t('loading')}</p>
  if (state.error)
    return (
      <div className="status status--error" role="alert">
        <p>{state.error.status === 404 ? state.error.message : t('loadError')}</p>
        {state.error.status !== 404 && (
          <button className="btn btn--ghost" onClick={state.reload}>{t('retry')}</button>
        )}
      </div>
    )
  return children(state.data)
}
