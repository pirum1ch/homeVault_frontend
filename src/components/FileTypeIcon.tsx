interface Props {
  mimeType: string
  name: string
}

function getFileType(mimeType: string, name: string): { label: string; color: string; bg: string } {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''

  if (mimeType.startsWith('image/')) return { label: 'IMG', color: '#4ade80', bg: 'rgba(74,222,128,0.12)' }
  if (mimeType.startsWith('video/')) return { label: 'VID', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' }
  if (mimeType.startsWith('audio/')) return { label: 'AUD', color: '#a78bfa', bg: 'rgba(167,139,250,0.12)' }
  if (mimeType === 'application/pdf') return { label: 'PDF', color: '#f87171', bg: 'rgba(248,113,113,0.12)' }
  if (['zip', 'tar', 'gz', 'rar', '7z', 'bz2'].includes(ext))
    return { label: 'ZIP', color: '#fbbf24', bg: 'rgba(251,191,36,0.12)' }
  if (['txt', 'md', 'log', 'csv', 'json', 'xml', 'yaml', 'yml', 'sh', 'py', 'js', 'ts'].includes(ext))
    return { label: 'TXT', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)' }
  if (['doc', 'docx', 'odt', 'rtf'].includes(ext))
    return { label: 'DOC', color: '#38bdf8', bg: 'rgba(56,189,248,0.12)' }
  if (['xls', 'xlsx', 'ods'].includes(ext))
    return { label: 'XLS', color: '#34d399', bg: 'rgba(52,211,153,0.12)' }
  if (['sql', 'db', 'sqlite'].includes(ext))
    return { label: 'SQL', color: '#fb923c', bg: 'rgba(251,146,60,0.12)' }

  return { label: 'FILE', color: '#9ca3af', bg: 'rgba(156,163,175,0.1)' }
}

export function FileTypeIcon({ mimeType, name }: Props) {
  const { label, color, bg } = getFileType(mimeType, name)
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      padding: '2px 6px', borderRadius: 3,
      background: bg, color, fontFamily: 'monospace',
      fontSize: 11, fontWeight: 700, letterSpacing: 0.5,
    }}>
      {label}
    </span>
  )
}

export { getFileType }
