import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { useNavigate } from 'react-router-dom'
import { changePassword } from '../api/auth'
import { activateNasConnection, createNasConnection, getNasConnections, updateNasConnection } from '../api/nasConnections'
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

  const isAdmin = user?.role === 'ADMIN'

  const { data: nasConnections = [] } = useQuery({
    queryKey: ['nasConnections'],
    queryFn: getNasConnections,
    enabled: isAdmin,
  })

  const webdavConn = nasConnections.find(c => c.type === 'WEBDAV')
  const smbConn = nasConnections.find(c => c.type === 'SMB' || c.type === undefined)

  // Pre-fill form whenever the existing WebDAV connection changes
  useEffect(() => {
    if (webdavConn) {
      setDavName(webdavConn.name)
      setDavHost(webdavConn.host)
      setDavPath(webdavConn.path || '/')
      setDavUsername(webdavConn.username || '')
      // password is never returned from API — leave blank (empty = keep current on update)
    }
  }, [webdavConn?.id])

  const activateMutation = useMutation({
    mutationFn: activateNasConnection,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nasConnections'] })
      qc.invalidateQueries({ queryKey: ['nasHealth'] })
      toast.success('Подключение активировано')
    },
    onError: () => toast.error('Ошибка активации подключения'),
  })

  const handleModeSwitch = (m: ConnectionMode) => {
    setConnectionMode(m)
    if (!isAdmin) return
    if (m === 'WEBDAV' && webdavConn && !webdavConn.active) {
      activateMutation.mutate(webdavConn.id)
    } else if (m === 'NAS' && smbConn && !smbConn.active) {
      activateMutation.mutate(smbConn.id)
    }
  }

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
      const payload = {
        type: 'WEBDAV' as const,
        name: davName.trim() || 'WebDAV',
        host: davHost.trim(),
        username: davUsername.trim() || undefined,
        path: davPath.trim() || '/',
        ...(davPassword.trim() ? { password: davPassword.trim() } : {}),
      }
      if (webdavConn) {
        const updated = await updateNasConnection(webdavConn.id, payload)
        if (!webdavConn.active) await activateNasConnection(updated.id)
        return updated
      }
      const created = await createNasConnection(payload)
      await activateNasConnection(created.id)
      return created
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nasConnections'] })
      qc.invalidateQueries({ queryKey: ['nasHealth'] })
      toast.success(webdavConn ? 'WebDAV подключение обновлено' : 'WebDAV подключение создано и активировано')
      setDavPassword('')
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
              disabled={activateMutation.isPending}
              onClick={() => handleModeSwitch(m)}
              style={{
                padding: '6px 14px', borderRadius: 5,
                border: connectionMode === m ? '1px solid #60a5fa' : '1px solid #2a2a2a',
                background: connectionMode === m ? 'rgba(96,165,250,0.1)' : '#1a1a1a',
                color: connectionMode === m ? '#60a5fa' : '#888',
                fontSize: 13, cursor: activateMutation.isPending ? 'not-allowed' : 'pointer',
                opacity: activateMutation.isPending ? 0.6 : 1,
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <p style={{ color: '#555', fontSize: 12, margin: 0 }}>
          {isAdmin
            ? 'Активирует соответствующее подключение на сервере и меняет отображение статусов'
            : 'Определяет отображение статусов файлов и индикатора хранилища'}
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
              {webdavConn
                ? 'Обновит конфигурацию WebDAV подключения. Пароль: оставьте пустым для сохранения текущего.'
                : 'Создаст новое WebDAV подключение и сделает его активным'}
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
                {webdavSetupMutation.isPending ? 'Сохранение...' : webdavConn ? 'Сохранить' : 'Создать и активировать'}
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
