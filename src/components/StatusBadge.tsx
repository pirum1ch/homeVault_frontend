import type { FileStatus } from '../types'
import { usePreferences } from '../context/PreferencesContext'

const STATUS_CONFIG: Record<FileStatus, { label: string; color: string; bg: string; dot: string }> = {
  STORED_ON_NAS: { label: 'STORED_ON_NAS', color: '#4ade80', bg: 'rgba(74,222,128,0.1)', dot: '#4ade80' },
  PENDING:       { label: 'PENDING',       color: '#fb923c', bg: 'rgba(251,146,60,0.1)',  dot: '#fb923c' },
  RETRYING:      { label: 'RETRYING',      color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  dot: '#fbbf24' },
  NAS_UNAVAILABLE: { label: 'NAS_UNAVAIL', color: '#f87171', bg: 'rgba(248,113,113,0.1)', dot: '#f87171' },
  FAILED:        { label: 'FAILED',        color: '#f87171', bg: 'rgba(248,113,113,0.15)', dot: '#f87171' },
}

export function StatusBadge({ status }: { status: FileStatus }) {
  const { connectionMode } = usePreferences()
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING
  const label = status === 'STORED_ON_NAS' && connectionMode === 'WEBDAV' ? 'DAV' : cfg.label
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '2px 8px', borderRadius: 3,
      background: cfg.bg, color: cfg.color,
      fontSize: 11, fontWeight: 600, letterSpacing: 0.3,
      fontFamily: 'monospace',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
      {label}
    </span>
  )
}
