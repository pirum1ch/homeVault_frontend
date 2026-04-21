import type { Page } from '@playwright/test'

export const ADMIN_USER = { username: 'admin', role: 'ADMIN' }
export const REGULAR_USER = { username: 'john', role: 'USER' }

export const MOCK_FILES_EMPTY = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: 0,
  size: 25,
}

export const MOCK_FILES_PAGE1 = {
  content: [
    {
      id: 'file-1',
      originalName: 'photo.jpg',
      size: 102400,
      mimeType: 'image/jpeg',
      status: 'STORED_ON_NAS',
      createdAt: '2026-04-18T10:00:00',
      nasPath: '/photos/photo.jpg',
    },
    {
      id: 'file-2',
      originalName: 'document.pdf',
      size: 204800,
      mimeType: 'application/pdf',
      status: 'PENDING',
      createdAt: '2026-04-18T11:00:00',
    },
    {
      id: 'file-3',
      originalName: 'notes.txt',
      size: 1024,
      mimeType: 'text/plain',
      status: 'RETRYING',
      createdAt: '2026-04-18T12:00:00',
    },
  ],
  totalElements: 3,
  totalPages: 1,
  page: 0,
  size: 25,
}

export const MOCK_FILES_PAGINATED = {
  page1: {
    content: Array.from({ length: 25 }, (_, i) => ({
      id: `file-${i + 1}`,
      originalName: `file-${i + 1}.txt`,
      size: 1024 * (i + 1),
      mimeType: 'text/plain',
      status: 'STORED_ON_NAS',
      createdAt: '2026-04-18T10:00:00',
    })),
    totalElements: 30,
    totalPages: 2,
    page: 0,
    size: 25,
  },
  page2: {
    content: Array.from({ length: 5 }, (_, i) => ({
      id: `file-${i + 26}`,
      originalName: `file-${i + 26}.txt`,
      size: 1024 * (i + 26),
      mimeType: 'text/plain',
      status: 'STORED_ON_NAS',
      createdAt: '2026-04-18T10:00:00',
    })),
    totalElements: 30,
    totalPages: 2,
    page: 1,
    size: 25,
  },
}

export const MOCK_USERS = [
  {
    id: 'user-1',
    name: 'Admin User',
    username: 'admin',
    role: 'ADMIN',
    createdAt: '2026-01-01T00:00:00',
    enabled: true,
  },
  {
    id: 'user-2',
    name: 'John Doe',
    username: 'john',
    role: 'USER',
    createdAt: '2026-02-01T00:00:00',
    enabled: true,
  },
]

export const MOCK_STATS: Record<string, object> = {
  'user-1': { fileCount: 15, totalSizeBytes: 1073741824, lastActivity: '2026-04-18T09:00:00' },
  'user-2': { fileCount: 3, totalSizeBytes: 512000, lastActivity: '2026-04-17T15:00:00' },
}

export async function setAuth(page: Page, user: typeof ADMIN_USER | typeof REGULAR_USER) {
  await page.addInitScript((u) => {
    localStorage.setItem('token', 'fake-test-token')
    localStorage.setItem('user', JSON.stringify(u))
  }, user)
}

export async function mockNasUp(page: Page) {
  await page.route(/\/health\/nas/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'UP' }) })
  )
}

export async function mockNasDown(page: Page) {
  await page.route(/\/health\/nas/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'DOWN' }) })
  )
}

export async function mockFilesPage(page: Page, data: object) {
  await page.route(/\/api\/files(\?|$|\/[^/]+$)/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) })
  )
}
