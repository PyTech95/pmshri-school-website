import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { LangProvider, useLang } from './lib/i18n.jsx'
import { SiteProvider } from './lib/site.jsx'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import Teachers from './pages/Teachers.jsx'
import Facilities from './pages/Facilities.jsx'
import { Gallery, Album } from './pages/Gallery.jsx'
import { Notices, NoticeDetail } from './pages/Notices.jsx'
import { Forms, FormFill } from './pages/Forms.jsx'
import Result from './pages/Result.jsx'
import Toppers from './pages/Toppers.jsx'
import Contact from './pages/Contact.jsx'
import NotFound from './pages/NotFound.jsx'

// The admin panel is loaded only when someone opens /admin, so visitors download less.
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'))

function Loading() {
  const { t } = useLang()
  return <p className="status">{t('loading')}</p>
}

export default function App() {
  return (
    <LangProvider>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<Loading />}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route
          element={
            <SiteProvider>
              <Layout />
            </SiteProvider>
          }
        >
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="facilities" element={<Facilities />} />
          <Route path="gallery" element={<Gallery />} />
          <Route path="gallery/:id" element={<Album />} />
          <Route path="notices" element={<Notices />} />
          <Route path="notices/:id" element={<NoticeDetail />} />
          <Route path="forms" element={<Forms />} />
          <Route path="forms/:id" element={<FormFill />} />
          <Route path="results" element={<Result />} />
          <Route path="toppers" element={<Toppers />} />
          <Route path="contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </LangProvider>
  )
}
