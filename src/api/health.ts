import { apiClient } from './client'
import type { NasHealth } from '../types'

export async function getNasHealth(): Promise<NasHealth> {
  const res = await apiClient.get<NasHealth>('/health/nas')
  return res.data
}
