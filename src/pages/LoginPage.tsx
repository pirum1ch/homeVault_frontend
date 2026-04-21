import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username || !password) {
      setError('Введите логин и пароль')
      return
    }
    setError('')
    setLoading(true)
    try {
      await login(username, password)
      // Determine redirect after login
      const storedUser = JSON.parse(localStorage.getItem('user') ?? '{}')
      if (storedUser.role === 'ADMIN') navigate('/admin/users')
      else navigate('/files')
    } catch {
      setError('Неверный логин или пароль')
      toast.error('Ошибка авторизации')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: '#0d0d0d', padding: 20,
    }}>
      <div style={{
        background: '#151515', border: '1px solid #252525',
        borderRadius: 8, padding: '36px 32px', width: '100%', maxWidth: 380,
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5 }}>
            <span style={{ color: '#e8e8e8' }}>Home</span>
            <span style={{ color: '#4ade80' }}>Vault</span>
          </div>
          <div style={{ color: '#555', fontSize: 13, marginTop: 4 }}>Домашнее NAS-хранилище</div>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <label style={labelStyle}>Логин</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              autoComplete="username"
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={labelStyle}>Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              style={inputStyle}
            />
          </div>

          {error && (
            <div style={{
              background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)',
              borderRadius: 4, padding: '8px 12px', color: '#f87171',
              fontSize: 13, marginBottom: 16,
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '10px 0',
              background: loading ? '#1e3d2b' : '#1e3d2b',
              border: '1px solid #4ade80',
              borderRadius: 5, color: '#4ade80',
              fontWeight: 600, fontSize: 14, cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s',
            }}
          >
            {loading ? 'Вход...' : 'Войти'}
          </button>
        </form>
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block', color: '#888', fontSize: 12,
  marginBottom: 5, fontWeight: 500,
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '9px 12px',
  background: '#1e1e1e', border: '1px solid #2a2a2a',
  borderRadius: 5, color: '#e8e8e8', fontSize: 14,
  outline: 'none',
}
