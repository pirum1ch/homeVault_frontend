import { apiClient } from './client'
import type {
  NasConnection,
  NasConnectionCreatePayload,
  NasConnectionUpdatePayload,
  NasTestResult,
  NasItem,
} from '../types'

export async function getNasConnections(): Promise<NasConnection[]> {
  const res = await apiClient.get<NasConnection[]>('/api/nas/connections')
  return res.data
}

export async function getNasConnection(id: string): Promise<NasConnection> {
  const res = await apiClient.get<NasConnection>(`/api/nas/connections/${id}`)
  return res.data
}

export async function createNasConnection(payload: NasConnectionCreatePayload): Promise<NasConnection> {
  const res = await apiClient.post<NasConnection>('/api/nas/connections', payload)
  return res.data
}

export async function updateNasConnection(id: string, payload: NasConnectionUpdatePayload): Promise<NasConnection> {
  const res = await apiClient.put<NasConnection>(`/api/nas/connections/${id}`, payload)
  return res.data
}

export async function deleteNasConnection(id: string): Promise<void> {
  await apiClient.delete(`/api/nas/connections/${id}`)
}

export async function activateNasConnection(id: string): Promise<NasConnection> {
  const res = await apiClient.post<NasConnection>(`/api/nas/connections/${id}/activate`)
  return res.data
}

export async function testNasConnection(id: string): Promise<NasTestResult> {
  const res = await apiClient.post<NasTestResult>(`/api/nas/connections/${id}/test`)
  return res.data
}

export async function browseNas(path = '/'): Promise<NasItem[]> {
  const res = await apiClient.get<NasItem[]>('/api/nas/browse', { params: { path } })
  return res.data
}
