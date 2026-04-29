import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { useNavigate } from 'react-router-dom'
import { changePassword } from '../api/auth'
import { activateNasConnection, createNasConnection } from '../api/nasConnections'
import toast from 'react-hot-toast'
import type { ConnectionMode, PageSize, Theme } from '../types'

export function UserProfilePage() {
  const { user, logout } = useAuth()
  const { theme, pageSize, connectionMode, setTheme, setPageSize, setConnectionMode } = usePreferences()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')

  const [davName, setDavName] = useState('WebDAV')
  const [davHost, setDavHost] = useState('')
  const [davPath, setDavPath] = useState('/')
  const [davUsername, setDavUsername] = useState('')
  const [davPassword, setDavPassword] = useState('')

  const passwordMutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      toast.success('Пароль изменён')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordError('')
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg ?? 'Ошибка смены пароля')
    },
  })

  const webdavSetupMutation = useMutation({
    mutationFn: async () => {
      const conn = await createNasConnection({
        type: 'WEBDAV',
        name: davName.trim() || 'WebDAV',
        host: davHost.trim(),
        username: davUsername.trim() || undefined,
        password: davPassword.trim() || undefined,
        path: davPath.trim() || '/',
      })
      await activateNasConnection(conn.id)
      return conn
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nasConnections'] })
      qc.invalidateQueries({ queryKey: ['nasHealth'] })
      toast.success('WebDAV подключение создано и активировано')
      setDavHost('')
      setDavUsername('')
      setDavPassword('')
      setDavPath('/')
      setDavName('WebDAV')
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg ?? 'Ошибка настройки WebDAV')
    },
  })

  const handleWebdavSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!davHost.trim()) return
    webdavSetupMutation.mutate()
  }

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError('')
    if (newPassword !== confirmPassword) {
      setPasswordError('Пароли не совпадают')
      return
    }
    passwordMutation.mutate(newPassword)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', padding: '0 20px' }}>
      <h2 style={{ color: '#e8e8e8', fontWeight: 600, marginBottom: 24, fontSize: 18 }}>Профиль</h2>

      {/* User info */}
      <section style={sectionStyle}>
        <h3 style={sectionTitle}>Пользователь</h3>
        <div style={rowStyle}>
          <span style={labelStyle}>Логин</span>
          <span style={valueStyle}>{user?.username}</span>
        </div>
        <div style={rowStyle}>
          <span style={labelStyle}>Роль</span>
          <span style={{
            ...valueStyle,
            background: user?.role === 'ADMIN' ? 'rgba(74,222,128,0.1)' : 'rgba(96,165,250,0.1)',
            color: user?.role === 'ADMIN' ? '#4ade80' : '#60a5fa',
            padding: '2px 8px', borderRadius: 3, fontSize: 12, fontFamily: 'monospace',
          }}>
            {user?.role}
          </span>
        </div>
      </section>

      {/* Change password */}
      <section style={sectionStyle}>
        <h3 style={sectionTitle}>Сменить пароль</h3>
        <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Новый пароль (мин. 6 символов)"
              required
              minLength={6}
              maxLength={255}
              style={inputStyle}
            />
          </div>
          <div>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Подтвердить новый пароль"
              required
              minLength={6}
              style={inputStyle}
            />
          </div>
          {passwordError && (
            <span style={{ color: '#f87171', fontSize: 12 }}>{passwordError}</span>
          )}
          <div>
            <button
              type="submit"
              disabled={passwordMutation.isPending}
              style={{
                padding: '7px 18px', background: 'rgba(96,165,250,0.1)',
                border: '1px solid rgba(96,165,250,0.3)', borderRadius: 5,
                color: '#60a5fa', fontSize: 13, cursor: passwordMutation.isPending ? 'not-allowed' : 'pointer',
                opacity: passwordMutation.isPending ? 0.6 : 1,
              }}
            >
              {passwordMutation.isPending ? 'Сохранение...' : 'Изменить пароль'}
            </button>
          </div>
        </form>
      </section>

      {/* Theme */}
      <section style={sectionStyle}>
        <h3 style={sectionTitle}>Тема оформления</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['dark', 'light', 'system'] as Theme[]).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              style={{
                padding: '6px 14px', borderRadius: 5,
                border: theme === t ? '1px solid #4ade80' : '1px solid #2a2a2a',
                background: theme === t ? 'rgba(74,222,128,0.1)' : '#1a1a1a',
                color: theme === t ? '#4ade80' : '#888',
                fontSize: 13, cursor: 'pointer',
              }}
            >
              {t === 'dark' ? '🌙 Тёмная' : t === 'light' ? '☀️ Светлая' : '⚙ Авто'}
            </button>
          ))}
        </div>
      </section>

      {/* Page size */}
      <section style={sectionStyle}>
        <h3 style={sectionTitle}>Файлов на странице</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          {([10, 25, 50, 100] as PageSize[]).map((s) => (
            <button
              key={s}
              onClick={() => setPageSize(s)}
              style={{
                padding: '6px 14px', borderRadius: 5,
                border: pageSize === s ? '1px solid #4ade80' : '1px solid #2a2a2a',
                background: pageSize === s ? 'rgba(74,222,128,0.1)' : '#1a1a1a',
                color: pageSize === s ? '#4ade80' : '#888',
                fontSize: 13, cursor: 'pointer',
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      {/* Connection mode */}
      <section style={sectionStyle}>
        <h3 style={sectionTitle}>Режим подключения</h3>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          {(['NAS', 'WEBDAV'] as ConnectionMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setConnectionMode(m)}
              style={{
                padding: '6px 14px', borderRadius: 5,
                border: connectionMode === m ? '1px solid #60a5fa' : '1px solid #2a2a2a',
                background: connectionMode === m ? 'rgba(96,165,250,0.1)' : '#1a1a1a',
                color: connectionMode === m ? '#60a5fa' : '#888',
                fontSize: 13, cursor: 'pointer',
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <p style={{ color: '#555', fontSize: 12, margin: 0 }}>
          Определяет отображение статусов файлов и индикатора хранилища
        </p>
      </section>

      {/* WebDAV quick-setup (admin only) */}
      {user?.role === 'ADMIN' && (
        <section style={sectionStyle}>
          <h3 style={sectionTitle}>Настройка WebDAV</h3>
          <form onSubmit={handleWebdavSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              style={inputStyle}
              value={davName}
              onChange={(e) => setDavName(e.target.value)}
              placeholder="Название (напр. WebDAV)"
              maxLength={100}
            />
            <input
              style={inputStyle}
              value={davHost}
              onChange={(e) => setDavHost(e.target.value)}
              placeholder="https://nas.example.com/webdav/"
              required
              maxLength={255}
            />
            <input
              style={inputStyle}
              value={davPath}
              onChange={(e) => setDavPath(e.target.value)}
              placeholder="Путь (напр. /)"
              maxLength={512}
            />
            <input
              style={inputStyle}
              value={davUsername}
              onChange={(e) => setDavUsername(e.target.value)}
              placeholder="Логин"
              maxLength={100}
            />
            <input
              style={inputStyle}
              type="password"
              value={davPassword}
              onChange={(e) => setDavPassword(e.target.value)}
              placeholder="Пароль"
              maxLength={255}
            />
            <p style={{ color: '#555', fontSize: 12, margin: 0 }}>
              Создаст новое WebDAV подключение и сделает его активным
            </p>
            <div>
              <button
                type="submit"
                disabled={webdavSetupMutation.isPending || !davHost.trim()}
                style={{
                  padding: '7px 18px', background: 'rgba(96,165,250,0.1)',
                  border: '1px solid rgba(96,165,250,0.3)', borderRadius: 5,
                  color: '#60a5fa', fontSize: 13,
                  cursor: webdavSetupMutation.isPending ? 'not-allowed' : 'pointer',
                  opacity: webdavSetupMutation.isPending ? 0.6 : 1,
                }}
              >
                {webdavSetupMutation.isPending ? 'Сохранение...' : 'Создать и активировать'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Logout */}
      <section style={{ marginTop: 32 }}>
        <button
          onClick={handleLogout}
          style={{
            padding: '9px 20px', background: 'rgba(248,113,113,0.1)',
            border: '1px solid rgba(248,113,113,0.3)', borderRadius: 5,
            color: '#f87171', fontSize: 14, cursor: 'pointer',
          }}
        >
          Выйти из аккаунта
        </button>
      </section>
    </div>
  )
}

const sectionStyle: React.CSSProperties = {
  background: '#151515', border: '1px solid #252525', borderRadius: 6,
  padding: '16px 20px', marginBottom: 16,
}
const sectionTitle: React.CSSProperties = {
  color: '#888', fontSize: 11, fontWeight: 600,
  letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 12, marginTop: 0,
}
const rowStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8,
}
const labelStyle: React.CSSProperties = {
  color: '#666', fontSize: 13, width: 80,
}
const valueStyle: React.CSSProperties = {
  color: '#e8e8e8', fontSize: 13,
}
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px', background: '#111', border: '1px solid #2a2a2a',
  borderRadius: 5, color: '#e8e8e8', fontSize: 13, boxSizing: 'border-box', outline: 'none',
}
