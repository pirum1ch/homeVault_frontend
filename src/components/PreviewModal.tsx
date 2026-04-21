import { useEffect, useState } from 'react'
import { getDownloadUrl, getPreviewUrl, getTextPreview } from '../api/files'
import type { FileMetadata } from '../types'

interface Props {
  file: FileMetadata
  onClose: () => void
}

function isImage(mimeType: string): boolean {
  return mimeType.startsWith('image/')
}

function isText(mimeType: string, name: string): boolean {
  if (mimeType.startsWith('text/')) return true
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  return ['json', 'xml', 'yaml', 'yml', 'md', 'log', 'csv', 'sh', 'py', 'js', 'ts', 'tsx', 'jsx', 'sql', 'env'].includes(ext)
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

export function PreviewModal({ file, onClose }: Props) {
  const [textContent, setTextContent] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const imgType = isImage(file.mimeType)
  const textType = isText(file.mimeType, file.originalName)

  useEffect(() => {
    if (textType && !imgType) {
      setLoading(true)
      getTextPreview(file.id)
        .then(setTextContent)
        .catch(() => setTextContent('Не удалось загрузить предпросмотр'))
        .finally(() => setLoading(false))
    }
  }, [file.id, imgType, textType])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.85)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#1a1a1a', border: '1px solid #2a2a2a',
          borderRadius: 8, maxWidth: 900, width: '100%',
          maxHeight: '90vh', display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 16px', borderBottom: '1px solid #2a2a2a',
        }}>
          <div>
            <div style={{ color: '#e8e8e8', fontWeight: 500, fontSize: 14 }}>{file.originalName}</div>
            <div style={{ color: '#666', fontSize: 12, marginTop: 2 }}>{formatBytes(file.size)} · {file.mimeType}</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <a
              href={getDownloadUrl(file.id)}
              style={{
                padding: '5px 12px', background: '#252525', border: '1px solid #333',
                borderRadius: 4, color: '#ccc', fontSize: 12, textDecoration: 'none',
                cursor: 'pointer',
              }}
            >
              Скачать
            </a>
            <button
              onClick={onClose}
              style={{
                padding: '5px 12px', background: '#252525', border: '1px solid #333',
                borderRadius: 4, color: '#ccc', fontSize: 12, cursor: 'pointer',
              }}
            >
              ✕ Закрыть
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: imgType ? 0 : 16 }}>
          {imgType && (
            <img
              src={getPreviewUrl(file.id)}
              alt={file.originalName}
              style={{ display: 'block', maxWidth: '100%', maxHeight: '75vh', margin: '0 auto', objectFit: 'contain' }}
            />
          )}
          {textType && !imgType && (
            loading
              ? <div style={{ color: '#666', padding: 20 }}>Загрузка...</div>
              : <pre style={{
                  margin: 0, color: '#ccc', fontSize: 12.5,
                  fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all',
                  lineHeight: 1.6,
                }}>
                  {textContent ?? ''}
                </pre>
          )}
          {!imgType && !textType && (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📁</div>
              <div style={{ color: '#888', marginBottom: 16 }}>Предпросмотр недоступен для этого типа файла</div>
              <a
                href={getDownloadUrl(file.id)}
                style={{
                  display: 'inline-block', padding: '8px 20px',
                  background: '#252525', border: '1px solid #333',
                  borderRadius: 4, color: '#ccc', fontSize: 13, textDecoration: 'none',
                }}
              >
                Скачать файл
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
