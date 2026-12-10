import { Outlet } from 'react-router-dom'
import { Footer } from './Footer'
import { Header } from './Header'

export function Layout() {
  return (
    <div className="app-shell">
      <Header />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
      <style>{`
        .app-shell {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
        }
        #main {
          flex: 1;
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
        }
      `}</style>
    </div>
  )
}
