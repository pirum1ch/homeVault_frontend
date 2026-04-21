import { useQuery } from '@tanstack/react-query'
import { getNasHealth } from '../api/health'

export function useNasHealth() {
  return useQuery({
    queryKey: ['nasHealth'],
    queryFn: getNasHealth,
    refetchInterval: 30000,
    retry: false,
  })
}
