import { apiClient } from './client'
import type { FileMetadata, PaginatedResponse } from '../types'

export async function getFiles(page: number, size: number): Promise<PaginatedResponse<FileMetadata>> {
  const res = await apiClient.get<PaginatedResponse<FileMetadata>>('/api/files', {
    params: { page, size },
  })
  return res.data
}

export async function getFile(id: string): Promise<FileMetadata> {
  const res = await apiClient.get<FileMetadata>(`/api/files/${id}`)
  return res.data
}

export async function uploadFile(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ id: string }> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await apiClient.post<{ id: string; fileName: string; status: string }>(
    '/api/upload',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (e.total && onProgress) {
          onProgress(Math.round((e.loaded * 100) / e.total))
        }
      },
    }
  )
  // Prefer body id, fall back to Location header
  const id = res.data?.id || res.headers['location']?.split('/').pop() || ''
  return { id }
}

export async function deleteFile(id: string): Promise<void> {
  await apiClient.delete(`/api/files/${id}`)
}

function apiBase(): string {
  return import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE_URL || '')
}

export function getPreviewUrl(id: string): string {
  return `${apiBase()}/api/files/${id}/preview`
}

export function getDownloadUrl(id: string): string {
  return `${apiBase()}/api/files/${id}/preview?download=true`
}

export async function getTextPreview(id: string): Promise<string> {
  const token = localStorage.getItem('token')
  const res = await fetch(getPreviewUrl(id), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  const text = await res.text()
  return text.slice(0, 65536)
}
