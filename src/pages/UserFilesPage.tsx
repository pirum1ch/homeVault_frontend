import { useCallback, useRef, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { useFiles, useDeleteFile, useUploadFile } from '../hooks/useFiles'
import { useNasHealth } from '../hooks/useNasHealth'
import { usePreferences } from '../context/PreferencesContext'
import { FileTypeIcon } from '../components/FileTypeIcon'
import { StatusBadge } from '../components/StatusBadge'
import { PreviewModal } from '../components/PreviewModal'
import type { FileMetadata } from '../types'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function UserFilesPage() {
  const { pageSize } = usePreferences()
  // UI page is 1-based; API page is 0-based
  const [page, setPage] = useState(1)
  const { data, isLoading, error } = useFiles(page - 1, pageSize)

  const files: FileMetadata[] = data?.content ?? []
  const totalPages = data?.totalPages ?? 1
  const totalElements = data?.totalElements ?? 0

  const { data: nasHealth } = useNasHealth()
  const uploadMutation = useUploadFile()
  const deleteMutation = useDeleteFile()

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [previewFile, setPreviewFile] = useState<FileMetadata | null>(null)
  const [uploadingFiles, setUploadingFiles] = useState<Map<string, number>>(new Map())

  const fileInputRef = useRef<HTMLInputElement>(null)

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }

  const toggleAll = () => {
    if (selected.size === files.length && files.length > 0) setSelected(new Set())
    else setSelected(new Set(files.map((f) => f.id)))
  }

  const handleUploadFiles = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach((file) => {
      const key = `${file.name}-${Date.now()}`
      setUploadingFiles((prev) => new Map(prev).set(key, 0))
      uploadMutation.mutate(
        {
          file,
          onProgress: (p) => setUploadingFiles((prev) => new Map(prev).set(key, p)),
        },
        {
          onSettled: () => {
            setUploadingFiles((prev) => {
              const n = new Map(prev)
              n.delete(key)
              return n
            })
          },
        }
      )
    })
  }, [uploadMutation])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleUploadFiles,
    noClick: true,
  })

  const handleDeleteSelected = async () => {
    if (selected.size === 0) return
    if (!window.confirm(`Удалить ${selected.size} файл(ов)?`)) return
    for (const id of selected) {
      await deleteMutation.mutateAsync(id)
    }
    setSelected(new Set())
  }

  const nasDown = nasHealth?.status === 'DOWN'

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '20px 20px' }}>
      {nasDown && (
        <div style={{
          background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)',
          borderRadius: 6, padding: '10px 14px', marginBottom: 16,
          color: '#f87171', fontSize: 13,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          ⚠ NAS недоступен — загруженные файлы будут переданы позже
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, color: '#666', fontSize: 13 }}>
        <span>/ home</span>
        <span>·</span>
        <span>{totalElements} файл{totalElements === 1 ? '' : totalElements < 5 ? 'а' : 'ов'}</span>
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={() => fileInputRef.current?.click()} style={primaryBtnStyle}>
          + Загрузить
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            const fs = Array.from(e.target.files ?? [])
            if (fs.length) handleUploadFiles(fs)
            e.target.value = ''
          }}
        />

        <button
          onClick={handleDeleteSelected}
          disabled={selected.size === 0}
          style={selected.size > 0 ? dangerBtnStyle : disabledBtnStyle}
        >
          x Удалить выбранные {selected.size > 0 ? `(${selected.size})` : ''}
        </button>

        <div style={{ flex: 1 }} />

        {[...uploadingFiles.entries()].map(([key, progress]) => (
          <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#888' }}>
            <div style={{ width: 80, height: 4, background: '#252525', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: '#4ade80', transition: 'width 0.2s' }} />
            </div>
            <span>{progress}%</span>
          </div>
        ))}
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        style={{
          border: `1px dashed ${isDragActive ? '#4ade80' : '#2a2a2a'}`,
          borderRadius: 6, padding: '12px 16px', marginBottom: 16,
          background: isDragActive ? 'rgba(74,222,128,0.05)' : '#111',
          color: '#555', fontSize: 13, textAlign: 'center',
          transition: 'border-color 0.2s, background 0.2s',
          cursor: 'default',
        }}
      >
        <input {...getInputProps()} />
        Перетащите файлы сюда или нажмите кнопку «Загрузить» ↗
      </div>

      {/* File table */}
      {isLoading ? (
        <div style={{ color: '#555', padding: 32, textAlign: 'center', fontSize: 13 }}>
          Загрузка файлов...
        </div>
      ) : error ? (
        <div style={{ color: '#f87171', padding: 32, textAlign: 'center', fontSize: 13 }}>
          Ошибка загрузки файлов
        </div>
      ) : files.length === 0 ? (
        <div style={{
          color: '#444', padding: '48px 20px', textAlign: 'center',
          border: '1px solid #1e1e1e', borderRadius: 6, background: '#111',
        }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
          <div style={{ fontSize: 14 }}>Нет файлов. Загрузите первый!</div>
        </div>
      ) : (
        <div style={{ border: '1px solid #1e1e1e', borderRadius: 6, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#111', borderBottom: '1px solid #1e1e1e' }}>
                  <th style={thStyle}>
                    <input
                      type="checkbox"
                      checked={selected.size === files.length && files.length > 0}
                      onChange={toggleAll}
                      style={{ accentColor: '#4ade80', cursor: 'pointer' }}
                    />
                  </th>
                  <th style={{ ...thStyle, textAlign: 'left' }}>ИМЯ</th>
                  <th style={{ ...thStyle, textAlign: 'left' }}>РАЗМЕР</th>
                  <th style={{ ...thStyle, textAlign: 'left' }}>ЗАГРУЖЕН</th>
                  <th style={{ ...thStyle, textAlign: 'left' }}>СТАТУС</th>
                  <th style={{ ...thStyle, textAlign: 'left' }}>ПРОГРЕСС</th>
                  <th style={{ ...thStyle, textAlign: 'right' }}>ДЕЙСТВИЯ</th>
                </tr>
              </thead>
              <tbody>
                {files.map((file) => (
                  <tr
                    key={file.id}
                    style={{
                      borderBottom: '1px solid #1a1a1a',
                      background: selected.has(file.id) ? 'rgba(74,222,128,0.04)' : 'transparent',
                      transition: 'background 0.1s',
                    }}
                    onMouseEnter={(e) => {
                      if (!selected.has(file.id))
                        (e.currentTarget as HTMLTableRowElement).style.background = '#141414'
                    }}
                    onMouseLeave={(e) => {
                      if (!selected.has(file.id))
                        (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'
                    }}
                  >
                    <td style={tdStyle}>
                      <input
                        type="checkbox"
                        checked={selected.has(file.id)}
                        onChange={() => toggleSelect(file.id)}
                        style={{ accentColor: '#4ade80', cursor: 'pointer' }}
                      />
                    </td>
                    <td style={{ ...tdStyle, maxWidth: 280 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <FileTypeIcon mimeType={file.mimeType} name={file.originalName} />
                        <button
                          onClick={() => setPreviewFile(file)}
                          style={{
                            background: 'none', border: 'none', color: '#e8e8e8',
                            cursor: 'pointer', fontSize: 13, textAlign: 'left',
                            padding: 0, fontFamily: 'monospace',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            maxWidth: 200,
                          }}
                          title={file.originalName}
                        >
                          {file.originalName}
                        </button>
                      </div>
                    </td>
                    <td style={{ ...tdStyle, color: '#888', fontSize: 12, fontFamily: 'monospace' }}>
                      {formatBytes(file.size)}
                    </td>
                    <td style={{ ...tdStyle, color: '#888', fontSize: 12, fontFamily: 'monospace' }}>
                      {formatDate(file.createdAt)}
                    </td>
                    <td style={tdStyle}>
                      <StatusBadge status={file.status} />
                    </td>
                    <td style={tdStyle}>
                      {(file.status === 'PENDING' || file.status === 'RETRYING') && (
                        <div style={{ width: 80, height: 3, background: '#252525', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{
                            width: '40%', height: '100%',
                            background: '#fbbf24', borderRadius: 2,
                            animation: 'indeterminate 1.5s ease infinite',
                          }} />
                        </div>
                      )}
                      {file.status === 'STORED_ON_NAS' && (
                        <span style={{ color: '#555', fontSize: 12 }}>—</span>
                      )}
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button onClick={() => setPreviewFile(file)} style={actionBtnStyle}>
                          preview
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Удалить "${file.originalName}"?`))
                              deleteMutation.mutate(file.id)
                          }}
                          style={{ ...actionBtnStyle, color: '#f87171', borderColor: '#3a1f1f' }}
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginTop: 14, color: '#555', fontSize: 12,
        }}>
          <span>
            Показано {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalElements)} из {totalElements}
          </span>
          <div style={{ display: 'flex', gap: 4 }}>
            {page > 1 && (
              <button onClick={() => setPage(p => p - 1)} style={pageBtnStyle}>‹</button>
            )}
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              const n = i + 1
              return (
                <button
                  key={n}
                  onClick={() => setPage(n)}
                  style={n === page ? { ...pageBtnStyle, background: '#252525', color: '#e8e8e8' } : pageBtnStyle}
                >
                  {n}
                </button>
              )
            })}
            {page < totalPages && (
              <button onClick={() => setPage(p => p + 1)} style={pageBtnStyle}>›</button>
            )}
          </div>
        </div>
      )}

      {totalElements > 0 && totalPages === 1 && (
        <div style={{ color: '#444', fontSize: 12, marginTop: 10 }}>
          {totalElements} файл{totalElements === 1 ? '' : totalElements < 5 ? 'а' : 'ов'}
        </div>
      )}

      {previewFile && (
        <PreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />
      )}

      <style>{`
        @keyframes indeterminate {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(300%); }
        }
      `}</style>
    </div>
  )
}

const thStyle: React.CSSProperties = {
  padding: '10px 12px', color: '#555', fontSize: 11,
  fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase',
}
const tdStyle: React.CSSProperties = {
  padding: '10px 12px', verticalAlign: 'middle',
}
const primaryBtnStyle: React.CSSProperties = {
  padding: '7px 16px', background: '#1e3d2b', border: '1px solid #2d5a3d',
  borderRadius: 5, color: '#4ade80', fontSize: 13, fontWeight: 500,
  cursor: 'pointer',
}
const dangerBtnStyle: React.CSSProperties = {
  padding: '7px 16px', background: '#3d1e1e', border: '1px solid #5a2d2d',
  borderRadius: 5, color: '#f87171', fontSize: 13, fontWeight: 500,
  cursor: 'pointer',
}
const disabledBtnStyle: React.CSSProperties = {
  padding: '7px 16px', background: '#1a1a1a', border: '1px solid #252525',
  borderRadius: 5, color: '#444', fontSize: 13, cursor: 'not-allowed',
}
const actionBtnStyle: React.CSSProperties = {
  padding: '4px 10px', background: '#1e1e1e', border: '1px solid #2a2a2a',
  borderRadius: 4, color: '#888', fontSize: 12, cursor: 'pointer',
  fontFamily: 'monospace',
}
const pageBtnStyle: React.CSSProperties = {
  padding: '4px 10px', background: '#1a1a1a', border: '1px solid #252525',
  borderRadius: 4, color: '#888', fontSize: 12, cursor: 'pointer', minWidth: 32,
}
