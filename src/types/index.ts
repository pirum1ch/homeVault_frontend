export type FileStatus =
  | 'PENDING'
  | 'STORED_ON_NAS'
  | 'RETRYING'
  | 'NAS_UNAVAILABLE'
  | 'FAILED'

export interface FileMetadata {
  id: string
  originalName: string
  size: number
  mimeType: string
  status: FileStatus
  createdAt: string
  nasPath?: string
}

export interface LoginResponse {
  token: string
  username: string
  role: string
}

export interface PaginatedResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  page: number
  size: number
}

export interface JwtPayload {
  sub: string
  iat: number
  exp: number
  role?: string
}

export interface User {
  username: string
  role: 'ADMIN' | 'USER'
}

export interface NasHealth {
  status: 'UP' | 'DOWN'
}

export interface AdminUser {
  id: string
  username: string
  role: string
  createdAt: string
}

export interface UserStats {
  fileCount: number
  totalSizeBytes: number
  lastActivity: string | null
}

export interface CreateUserPayload {
  name: string
  username: string
  password: string
  role: 'USER' | 'ADMIN'
}

export type NasConnectionType = 'SMB' | 'WEBDAV'

export interface NasConnection {
  id: string
  name: string
  host: string
  share?: string
  type: NasConnectionType
  username: string | null
  path: string
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface NasConnectionCreatePayload {
  type: NasConnectionType
  name: string
  host: string
  share?: string
  username?: string
  password?: string
  path?: string
}

export interface NasConnectionUpdatePayload {
  type?: NasConnectionType
  name?: string
  host?: string
  share?: string
  username?: string
  password?: string
  path?: string
}

export interface NasTestResult {
  reachable: boolean
  connectionId: string
}

export interface NasItem {
  name: string
  path: string
  isDirectory: boolean
  size: number
  modifiedAt: string
}

export type Theme = 'light' | 'dark' | 'system'
export type PageSize = 10 | 25 | 50 | 100
export type ConnectionMode = 'NAS' | 'WEBDAV'
