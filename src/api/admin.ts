import { apiClient } from './client'
import type { AdminUser, CreateUserPayload, UserStats } from '../types'

export async function getAdminUsers(): Promise<AdminUser[]> {
  const res = await apiClient.get<AdminUser[]>('/api/admin/users')
  return res.data
}

export async function getUserStats(userId: string): Promise<UserStats> {
  const res = await apiClient.get<UserStats>(`/api/admin/users/${userId}/stats`)
  return res.data
}

export async function deleteAdminUser(userId: string): Promise<void> {
  await apiClient.delete(`/api/admin/users/${userId}`)
}

export async function createAdminUser(payload: CreateUserPayload): Promise<AdminUser> {
  const res = await apiClient.post<AdminUser>('/api/admin/users', payload)
  return res.data
}
