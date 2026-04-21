import { Outlet } from 'react-router-dom'
import { AppBar } from '../components/AppBar'

export function RootLayout() {
  return (
    <div style={{ minHeight: '100vh', background: '#0d0d0d' }}>
      <AppBar />
      <main>
        <Outlet />
      </main>
    </div>
  )
}
