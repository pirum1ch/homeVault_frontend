import { useNasHealth } from '../hooks/useNasHealth'

export function NasIndicator() {
  const { data, isLoading } = useNasHealth()

  if (isLoading) {
    return (
      <span style={{ color: '#666', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#555', display: 'inline-block' }} />
        NAS
      </span>
    )
  }

  const isUp = data?.status === 'UP'
  return (
    <span style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 5, color: isUp ? '#4ade80' : '#f87171' }}>
      <span style={{
        width: 7, height: 7, borderRadius: '50%',
        background: isUp ? '#4ade80' : '#f87171',
        boxShadow: isUp ? '0 0 6px #4ade80' : '0 0 6px #f87171',
        display: 'inline-block',
      }} />
      NAS · {isUp ? 'UP' : 'DOWN'}
    </span>
  )
}
