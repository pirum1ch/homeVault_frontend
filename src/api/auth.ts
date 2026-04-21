import { apiClient } from './client'
import type { LoginResponse } from '../types'

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await apiClient.post<LoginResponse>('/api/auth/login', { username, password })
  return res.data
}

export async function changePassword(newPassword: string): Promise<void> {
  await apiClient.put('/api/profile', { password: newPassword })
}
