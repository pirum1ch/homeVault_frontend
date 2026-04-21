import { test, expect } from '@playwright/test'
import { setAuth, ADMIN_USER, REGULAR_USER, MOCK_USERS, MOCK_STATS } from './helpers'

function mockAdminApi(page: import('@playwright/test').Page) {
  page.route(/\/api\/admin\/users\/[^/]+\/stats/, (route) => {
    const url = route.request().url()
    const parts = url.split('/')
    const userId = parts[parts.indexOf('users') + 1] ?? ''
    const stats = MOCK_STATS[userId] ?? { fileCount: 0, totalSizeBytes: 0, lastActivity: null }
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(stats) })
  })
  page.route(/\/api\/admin\/users(\?|$)/, (route) => {
    if (route.request().method() === 'GET') {
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_USERS) })
    } else {
      route.continue()
    }
  })
}

test.describe('Admin users page', () => {
  test('shows users table with usernames', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    mockAdminApi(page)

    await page.goto('/admin/users')
    await expect(page.getByText('admin', { exact: true })).toBeVisible()
    await expect(page.getByText('john', { exact: true })).toBeVisible()
  })

  test('shows role badges', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    mockAdminApi(page)

    await page.goto('/admin/users')
    await expect(page.getByText('ADMIN').first()).toBeVisible()
    await expect(page.getByText('USER')).toBeVisible()
  })

  test('shows file count from stats', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    mockAdminApi(page)

    await page.goto('/admin/users')
    await expect(page.getByText('15')).toBeVisible()
    await expect(page.getByText('3')).toBeVisible()
  })

  test('shows formatted file size from stats', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    mockAdminApi(page)

    await page.goto('/admin/users')
    await expect(page.getByText('1.00 GB')).toBeVisible()
    await expect(page.getByText('500.0 KB')).toBeVisible()
  })

  test('refresh button is visible', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    mockAdminApi(page)

    await page.goto('/admin/users')
    await expect(page.getByRole('button', { name: 'Обновить' })).toBeVisible()
  })

  test('delete button is visible for each user row', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    mockAdminApi(page)

    await page.goto('/admin/users')
    const delButtons = page.locator('button:has-text("del")')
    await expect(delButtons).toHaveCount(2)
  })

  test('shows error when API fails', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await page.route(/\/api\/admin\/users(\?|$)/, (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'error' }) })
    )

    await page.goto('/admin/users')
    await expect(page.getByText('Ошибка загрузки пользователей')).toBeVisible()
  })

  test('regular user is redirected from admin page', async ({ page }) => {
    await setAuth(page, REGULAR_USER)
    await page.route(/\/api\/files(\?|$)/, (route) =>
      route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, page: 0, size: 25 }),
      })
    )
    await page.route(/\/health\/nas/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'UP' }) })
    )

    await page.goto('/admin/users')
    await expect(page).not.toHaveURL('/admin/users')
  })
})
