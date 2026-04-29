import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  activateNasConnection,
  createNasConnection,
  deleteNasConnection,
  getNasConnections,
  testNasConnection,
  updateNasConnection,
} from '../api/nasConnections'
import type { NasConnection, NasConnectionCreatePayload, NasConnectionType, NasConnectionUpdatePayload } from '../types'
import toast from 'react-hot-toast'

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 10px', background: '#111', border: '1px solid #2a2a2a',
  borderRadius: 5, color: '#e8e8e8', fontSize: 13, fontFamily: 'monospace', boxSizing: 'border-box',
  outline: 'none',
}

const labelStyle: React.CSSProperties = {
  color: '#555', fontSize: 11, fontWeight: 600, letterSpacing: 0.5,
  textTransform: 'uppercase', display: 'block', marginBottom: 6,
}

export function NasConnectionsPage() {
  const qc = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState<NasConnection | null>(null)

  const { data: connections = [], isLoading, error } = useQuery({
    queryKey: ['nasConnections'],
    queryFn: getNasConnections,
    retry: false,
  })

  const deleteMutation = useMutation({
    mutationFn: deleteNasConnection,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nasConnections'] })
      toast.success('Подключение удалено')
    },
    onError: () => toast.error('Ошибка удаления'),
  })

  const activateMutation = useMutation({
    mutationFn: activateNasConnection,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nasConnections'] })
      qc.invalidateQueries({ queryKey: ['nasHealth'] })
      toast.success('Подключение активировано')
    },
    onError: () => toast.error('Ошибка активации'),
  })

  const testMutation = useMutation({
    mutationFn: testNasConnection,
    onSuccess: (result) => {
      if (result.reachable) {
        toast.success('NAS доступен')
      } else {
        toast.error('NAS недоступен')
      }
    },
    onError: () => toast.error('Ошибка проверки подключения'),
  })

  const createMutation = useMutation({
    mutationFn: createNasConnection,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nasConnections'] })
      toast.success('Подключение добавлено')
      setShowCreate(false)
    },
    onError: () => toast.error('Ошибка создания подключения'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: NasConnectionUpdatePayload }) =>
      updateNasConnection(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['nasConnections'] })
      toast.success('Подключение обновлено')
      setEditTarget(null)
    },
    onError: () => toast.error('Ошибка обновления подключения'),
  })

  const handleDelete = (conn: NasConnection) => {
    if (window.confirm(`Удалить подключение "${conn.name}"?`))
      deleteMutation.mutate(conn.id)
  }

  const headers = ['Название', 'Тип', 'Хост', 'Ресурс', 'Путь', 'Логин', 'Статус', 'Действия']

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <h2 style={{ color: '#e8e8e8', fontWeight: 600, fontSize: 18, margin: 0 }}>NAS / WebDAV Подключения</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setShowCreate(true)}
            style={{
              padding: '6px 14px', background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.3)',
              borderRadius: 5, color: '#60a5fa', fontSize: 13, cursor: 'pointer',
            }}
          >
            + Добавить
          </button>
          <button
            onClick={() => qc.invalidateQueries({ queryKey: ['nasConnections'] })}
            style={{
              padding: '6px 14px', background: '#1a1a1a', border: '1px solid #2a2a2a',
              borderRadius: 5, color: '#888', fontSize: 13, cursor: 'pointer',
            }}
          >
            Обновить
          </button>
        </div>
      </div>

      {showCreate && (
        <ConnectionModal
          title="Новое подключение"
          onClose={() => setShowCreate(false)}
          onSubmit={(payload) => createMutation.mutate(payload as NasConnectionCreatePayload)}
          isLoading={createMutation.isPending}
        />
      )}

      {editTarget && (
        <ConnectionModal
          title={`Изменить: ${editTarget.name}`}
          initial={editTarget}
          onClose={() => setEditTarget(null)}
          onSubmit={(payload) => updateMutation.mutate({ id: editTarget.id, payload })}
          isLoading={updateMutation.isPending}
          isEdit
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
          Ошибка загрузки подключений
        </div>
      )}

      {!isLoading && !error && connections.length === 0 && (
        <div style={{ color: '#444', padding: 32, textAlign: 'center', fontSize: 13 }}>
          Нет NAS/WebDAV подключений
        </div>
      )}

      {!isLoading && !error && connections.length > 0 && (
        <div style={{ border: '1px solid #1e1e1e', borderRadius: 6, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#111', borderBottom: '1px solid #1e1e1e' }}>
                  {headers.map((h) => (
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
                {connections.map((conn) => (
                  <tr key={conn.id} style={{ borderBottom: '1px solid #1a1a1a' }}>
                    <td style={{ padding: '10px 12px', color: '#e8e8e8', fontSize: 13, fontFamily: 'monospace' }}>
                      {conn.name}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{
                        background: conn.type === 'WEBDAV' ? 'rgba(96,165,250,0.1)' : 'rgba(255,255,255,0.05)',
                        color: conn.type === 'WEBDAV' ? '#60a5fa' : '#666',
                        padding: '2px 8px', borderRadius: 3, fontSize: 11,
                        fontFamily: 'monospace', fontWeight: 600,
                      }}>
                        {conn.type ?? 'SMB'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', color: '#e8e8e8', fontSize: 13, fontFamily: 'monospace' }}>
                      {conn.host}
                    </td>
                    <td style={{ padding: '10px 12px', color: '#888', fontSize: 13, fontFamily: 'monospace' }}>
                      {conn.share ?? '—'}
                    </td>
                    <td style={{ padding: '10px 12px', color: '#888', fontSize: 12, fontFamily: 'monospace' }}>
                      {conn.path || '/'}
                    </td>
                    <td style={{ padding: '10px 12px', color: '#888', fontSize: 12, fontFamily: 'monospace' }}>
                      {conn.username || '—'}
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{
                        background: conn.active ? 'rgba(74,222,128,0.1)' : 'rgba(255,255,255,0.05)',
                        color: conn.active ? '#4ade80' : '#555',
                        padding: '2px 8px', borderRadius: 3, fontSize: 11, fontFamily: 'monospace', fontWeight: 600,
                      }}>
                        {conn.active ? 'ACTIVE' : 'inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button
                          disabled={conn.active || activateMutation.isPending}
                          onClick={() => activateMutation.mutate(conn.id)}
                          style={{
                            padding: '4px 10px', background: conn.active ? 'transparent' : 'rgba(74,222,128,0.08)',
                            border: `1px solid ${conn.active ? '#2a2a2a' : 'rgba(74,222,128,0.3)'}`,
                            borderRadius: 4, color: conn.active ? '#444' : '#4ade80',
                            fontSize: 12, cursor: conn.active ? 'default' : 'pointer', fontFamily: 'monospace',
                          }}
                        >
                          Активировать
                        </button>
                        <button
                          disabled={testMutation.isPending}
                          onClick={() => testMutation.mutate(conn.id)}
                          style={{
                            padding: '4px 10px', background: 'rgba(96,165,250,0.08)',
                            border: '1px solid rgba(96,165,250,0.25)',
                            borderRadius: 4, color: '#60a5fa',
                            fontSize: 12, cursor: 'pointer', fontFamily: 'monospace',
                          }}
                        >
                          Тест
                        </button>
                        <button
                          onClick={() => setEditTarget(conn)}
                          style={{
                            padding: '4px 10px', background: '#1e1e1e', border: '1px solid #2a2a2a',
                            borderRadius: 4, color: '#aaa', fontSize: 12, cursor: 'pointer', fontFamily: 'monospace',
                          }}
                        >
                          Изм.
                        </button>
                        <button
                          onClick={() => handleDelete(conn)}
                          style={{
                            padding: '4px 10px', background: '#1e1e1e', border: '1px solid #3a1f1f',
                            borderRadius: 4, color: '#f87171', fontSize: 12, cursor: 'pointer', fontFamily: 'monospace',
                          }}
                        >
                          del
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function ConnectionModal({
  title,
  initial,
  onClose,
  onSubmit,
  isLoading,
  isEdit = false,
}: {
  title: string
  initial?: NasConnection
  onClose: () => void
  onSubmit: (payload: NasConnectionCreatePayload | NasConnectionUpdatePayload) => void
  isLoading: boolean
  isEdit?: boolean
}) {
  const [connType, setConnType] = useState<NasConnectionType>(initial?.type ?? 'SMB')
  const [name, setName] = useState(initial?.name ?? '')
  const [host, setHost] = useState(initial?.host ?? '')
  const [share, setShare] = useState(initial?.share ?? '')
  const [username, setUsername] = useState(initial?.username ?? '')
  const [password, setPassword] = useState('')
  const [path, setPath] = useState(initial?.path ?? '/')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isEdit) {
      const payload: NasConnectionUpdatePayload = { type: connType }
      if (name.trim()) payload.name = name.trim()
      if (host.trim()) payload.host = host.trim()
      if (connType === 'SMB' && share.trim()) payload.share = share.trim()
      if (username.trim() !== (initial?.username ?? '')) payload.username = username.trim()
      if (password.trim()) payload.password = password.trim()
      if (path.trim()) payload.path = path.trim()
      onSubmit(payload)
    } else {
      onSubmit({
        type: connType,
        name: name.trim(),
        host: host.trim(),
        ...(connType === 'SMB' && share.trim() ? { share: share.trim() } : {}),
        username: username.trim() || undefined,
        password: password.trim() || undefined,
        path: path.trim() || '/',
      })
    }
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
        padding: 24, width: 420, boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}>
        <h3 style={{ color: '#e8e8e8', margin: '0 0 20px', fontSize: 15, fontWeight: 600 }}>
          {title}
        </h3>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>Тип подключения *</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['SMB', 'WEBDAV'] as NasConnectionType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setConnType(t)}
                  style={{
                    padding: '6px 14px', borderRadius: 5,
                    border: connType === t ? '1px solid #60a5fa' : '1px solid #2a2a2a',
                    background: connType === t ? 'rgba(96,165,250,0.1)' : '#1a1a1a',
                    color: connType === t ? '#60a5fa' : '#888',
                    fontSize: 13, cursor: 'pointer',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label style={labelStyle}>Название *</label>
            <input
              style={inputStyle}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={connType === 'WEBDAV' ? 'Cloud WebDAV' : 'Домашний NAS'}
              required={!isEdit}
              maxLength={100}
            />
          </div>
          <div>
            <label style={labelStyle}>Хост *</label>
            <input
              style={inputStyle}
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder={connType === 'WEBDAV' ? 'https://nas.example.com/webdav/' : '192.168.1.1'}
              required={!isEdit}
              maxLength={255}
            />
          </div>
          {connType === 'SMB' && (
            <div>
              <label style={labelStyle}>Ресурс (share) *</label>
              <input
                style={inputStyle}
                value={share}
                onChange={(e) => setShare(e.target.value)}
                placeholder="files"
                required={!isEdit}
                maxLength={255}
              />
            </div>
          )}
          <div>
            <label style={labelStyle}>Путь</label>
            <input
              style={inputStyle}
              value={path}
              onChange={(e) => setPath(e.target.value)}
              placeholder="/"
              maxLength={512}
            />
          </div>
          <div>
            <label style={labelStyle}>Логин</label>
            <input
              style={inputStyle}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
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
              placeholder={isEdit ? '•••••• (оставьте пустым для сохранения текущего)' : ''}
              maxLength={255}
            />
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
              {isLoading ? 'Сохранение...' : isEdit ? 'Сохранить' : 'Создать'}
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
