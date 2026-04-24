import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { NasIndicator } from './NasIndicator'

export function AppBar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navLink = (to: string, label: string) => {
    const active = location.pathname === to || location.pathname.startsWith(to + '/')
    return (
      <Link
        to={to}
        style={{
          color: active ? '#e8e8e8' : '#888',
          textDecoration: 'none',
          fontSize: 14,
          fontWeight: active ? 500 : 400,
          padding: '4px 8px',
          borderRadius: 4,
          background: active ? 'rgba(255,255,255,0.07)' : 'transparent',
          transition: 'color 0.15s, background 0.15s',
        }}
      >
        {label}
      </Link>
    )
  }

  const initials = user?.username.slice(0, 2).toUpperCase() ?? 'HV'

  return (
    <header style={{
      background: '#111',
      borderBottom: '1px solid #222',
      position: 'sticky', top: 0, zIndex: 50,
    }}>
      <div style={{
        maxWidth: 1280, margin: '0 auto',
        display: 'flex', alignItems: 'center',
        padding: '0 20px', height: 48, gap: 24,
      }}>
        {/* Logo */}
        <Link to="/files" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 2 }}>
          <span style={{ color: '#e8e8e8', fontWeight: 700, fontSize: 16, letterSpacing: -0.5 }}>Home</span>
          <span style={{ color: '#4ade80', fontWeight: 700, fontSize: 16, letterSpacing: -0.5 }}>Vault</span>
        </Link>

        {/* Nav links */}
        <nav style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {navLink('/files', 'Файлы')}
          {navLink('/profile', 'Профиль')}
          {user?.role === 'ADMIN' && navLink('/admin/users', 'Пользователи')}
          {user?.role === 'ADMIN' && navLink('/admin/nas', 'NAS')}
        </nav>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        {/* NAS indicator */}
        <NasIndicator />

        {/* User avatar with dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              width: 32, height: 32, borderRadius: '50%',
              background: '#2d5a3d', border: '1px solid #4ade80',
              color: '#4ade80', fontWeight: 700, fontSize: 12,
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {initials}
          </button>

          {menuOpen && (
            <div
              style={{
                position: 'absolute', right: 0, top: '100%', marginTop: 6,
                background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 6,
                minWidth: 160, boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                zIndex: 100,
              }}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <div style={{ padding: '8px 12px', borderBottom: '1px solid #2a2a2a' }}>
                <div style={{ color: '#e8e8e8', fontSize: 13, fontWeight: 500 }}>{user?.username}</div>
                <div style={{ color: '#666', fontSize: 11 }}>{user?.role}</div>
              </div>
              <button
                onClick={() => { setMenuOpen(false); navigate('/profile') }}
                style={menuBtnStyle}
              >
                Профиль
              </button>
              <button onClick={() => { setMenuOpen(false); handleLogout() }} style={{ ...menuBtnStyle, color: '#f87171' }}>
                Выйти
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

const menuBtnStyle: React.CSSProperties = {
  display: 'block', width: '100%', textAlign: 'left',
  padding: '8px 12px', background: 'none', border: 'none',
  color: '#ccc', fontSize: 13, cursor: 'pointer',
}
