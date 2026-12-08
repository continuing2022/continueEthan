import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { cardList } from './config/cards'
import { identity } from './config/site'
import { Home } from './pages/Home'

const SectionPage = lazy(() =>
  import('./pages/SectionPage').then((m) => ({ default: m.SectionPage })),
)

export function App() {
  const pathname = useLocation().pathname.replace(/\/+$/, '') || '/'
  const previousPath = useRef(pathname)
  const current = cardList.find(({ id }) => pathname === `/${id}`)
  const returnFrom = pathname === '/' ? cardList.find(({ id }) => previousPath.current === `/${id}`)?.id : null
  useLayoutEffect(() => {
    previousPath.current = pathname
    document.title = current ? `${current.title} · ${identity.name}` : identity.name
    if (pathname === '/') window.scrollTo(0, 0)
  }, [pathname, current])

  return (
    <Suspense fallback={<div className="route-loading" aria-live="polite" />}>
      <Routes>
        <Route path="/" element={<Home returnFrom={returnFrom} />} />
        {cardList.map(({ id }) => (
          <Route key={id} path={`/${id}`} element={<SectionPage key={id} id={id} />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
