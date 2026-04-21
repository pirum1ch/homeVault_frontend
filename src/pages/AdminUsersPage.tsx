import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { createAdminUser, deleteAdminUser, getAdminUsers, getUserStats } from '../api/admin'
import type { CreateUserPayload } from '../types'
import toast from 'react-hot-toast'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

export function AdminUsersPage() {
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: getAdminUsers,
    retry: false,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteAdminUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminUsers'] })
      toast.success('Пользователь удалён')
    },
    onError: () => toast.error('Ошибка удаления'),
  })

  const createMutation = useMutation({
    mutationFn: createAdminUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adminUsers'] })
      toast.success('Пользователь создан')
      setShowModal(false)
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error
      toast.error(msg ?? 'Ошибка создания пользователя')
    },
  })

  const handleDelete = (id: string, username: string) => {
    if (window.confirm(`Удалить пользователя "${username}" и все его файлы?`))
      deleteMutation.mutate(id)
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 style={{ color: '#e8e8e8', fontWeight: 600, fontSize: 18, margin: 0 }}>Пользователи</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setShowModal(true)}
            style={{
              padding: '6px 14px', background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.3)',
              borderRadius: 5, color: '#60a5fa', fontSize: 13, cursor: 'pointer',
            }}
          >
            + Добавить пользователя
          </button>
          <button
            onClick={() => qc.invalidateQueries({ queryKey: ['adminUsers'] })}
            style={{
              padding: '6px 14px', background: '#1a1a1a', border: '1px solid #2a2a2a',
              borderRadius: 5, color: '#888', fontSize: 13, cursor: 'pointer',
            }}
          >
            Обновить
          </button>
        </div>
      </div>

      {showModal && (
        <CreateUserModal
          onClose={() => setShowModal(false)}
          onSubmit={(payload) => createMutation.mutate(payload)}
          isLoading={createMutation.isPending}
        />
      )}

      {isLoading && (
        <div style={{ color: '#555', padding: 32, textAlign: 'center' }}>Загрузка...</div>
      )}

      {error && (
        <div style={{
          background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)',
          borderRadius: 6, padding: '16px 20px', color: '#f87171', fontSize: 13,
        }}>
          Ошибка загрузки пользователей
        </div>
      )}

      {!isLoading && !error && users.length === 0 && (
        <div style={{ color: '#444', padding: 32, textAlign: 'center', fontSize: 13 }}>
          Нет пользователей
        </div>
      )}

      {!isLoading && !error && users.length > 0 && (
        <div style={{ border: '1px solid #1e1e1e', borderRadius: 6, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#111', borderBottom: '1px solid #1e1e1e' }}>
                  {['Логин', 'Роль', 'Зарегистрирован', 'Файлы', 'Размер', 'Действия'].map((h) => (
                    <th key={h} style={{
                      padding: '10px 12px', color: '#555', fontSize: 11,
                      fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase',
                      textAlign: h === 'Действия' ? 'right' : 'left',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    onDelete={() => handleDelete(user.id, user.username)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function CreateUserModal({
  onClose,
  onSubmit,
  isLoading,
}: {
  onClose: () => void
  onSubmit: (payload: CreateUserPayload) => void
  isLoading: boolean
}) {
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'USER' | 'ADMIN'>('USER')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !username.trim() || !password.trim()) return
    onSubmit({ name: name.trim(), username: username.trim(), password, role })
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '8px 10px', background: '#111', border: '1px solid #2a2a2a',
    borderRadius: 5, color: '#e8e8e8', fontSize: 13, fontFamily: 'monospace', boxSizing: 'border-box',
    outline: 'none',
  }

  const labelStyle: React.CSSProperties = {
    color: '#555', fontSize: 11, fontWeight: 600, letterSpacing: 0.5,
    textTransform: 'uppercase', display: 'block', marginBottom: 6,
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div style={{
        background: '#161616', border: '1px solid #2a2a2a', borderRadius: 8,
        padding: 24, width: 380, boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}>
        <h3 style={{ color: '#e8e8e8', margin: '0 0 20px', fontSize: 15, fontWeight: 600 }}>
          Новый пользователь
        </h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>Имя</label>
            <input
              style={inputStyle}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Иван Иванов"
              autoFocus
              required
              minLength={1}
              maxLength={255}
            />
          </div>
          <div>
            <label style={labelStyle}>Логин</label>
            <input
              style={inputStyle}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username (мин. 3 символа)"
              required
              minLength={3}
              maxLength={100}
            />
          </div>
          <div>
            <label style={labelStyle}>Пароль</label>
            <input
              style={inputStyle}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="мин. 6 символов"
              required
              minLength={6}
              maxLength={255}
            />
          </div>
          <div>
            <label style={labelStyle}>Роль</label>
            <select
              style={{ ...inputStyle, cursor: 'pointer' }}
              value={role}
              onChange={(e) => setRole(e.target.value as 'USER' | 'ADMIN')}
            >
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                flex: 1, padding: '8px 0', background: 'rgba(96,165,250,0.15)',
                border: '1px solid rgba(96,165,250,0.35)', borderRadius: 5,
                color: '#60a5fa', fontSize: 13, cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.6 : 1,
              }}
            >
              {isLoading ? 'Создание...' : 'Создать'}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1, padding: '8px 0', background: '#1a1a1a',
                border: '1px solid #2a2a2a', borderRadius: 5,
                color: '#888', fontSize: 13, cursor: 'pointer',
              }}
            >
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function UserRow({ user, onDelete }: { user: { id: string; username: string; role: string; createdAt: string }; onDelete: () => void }) {
  const { data: stats } = useQuery({
    queryKey: ['userStats', user.id],
    queryFn: () => getUserStats(user.id),
    retry: false,
  })

  return (
    <tr style={{ borderBottom: '1px solid #1a1a1a' }}>
      <td style={{ padding: '10px 12px', color: '#e8e8e8', fontSize: 13, fontFamily: 'monospace' }}>
        {user.username}
      </td>
      <td style={{ padding: '10px 12px' }}>
        <span style={{
          background: user.role === 'ADMIN' ? 'rgba(74,222,128,0.1)' : 'rgba(96,165,250,0.1)',
          color: user.role === 'ADMIN' ? '#4ade80' : '#60a5fa',
          padding: '2px 8px', borderRadius: 3, fontSize: 11, fontFamily: 'monospace', fontWeight: 600,
        }}>
          {user.role}
        </span>
      </td>
      <td style={{ padding: '10px 12px', color: '#888', fontSize: 12, fontFamily: 'monospace' }}>
        {new Date(user.createdAt).toLocaleDateString('ru-RU')}
      </td>
      <td style={{ padding: '10px 12px', color: '#888', fontSize: 12 }}>
        {stats ? stats.fileCount : '—'}
      </td>
      <td style={{ padding: '10px 12px', color: '#888', fontSize: 12 }}>
        {stats ? formatBytes(stats.totalSizeBytes) : '—'}
      </td>
      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
        <button
          onClick={onDelete}
          style={{
            padding: '4px 10px', background: '#1e1e1e', border: '1px solid #3a1f1f',
            borderRadius: 4, color: '#f87171', fontSize: 12, cursor: 'pointer', fontFamily: 'monospace',
          }}
        >
          del
        </button>
      </td>
    </tr>
  )
}
