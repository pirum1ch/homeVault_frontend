import { test, expect } from '@playwright/test'

const ADMIN_RESPONSE = { token: 'fake-admin-token', username: 'admin', role: 'ADMIN' }
const USER_RESPONSE = { token: 'fake-user-token', username: 'john', role: 'USER' }

function mockLogin(response: object) {
  return async ({ page }: { page: import('@playwright/test').Page }) => {
    await page.route(/\/api\/auth\/login/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(response) })
    )
    await page.route(/\/api\/files(\?|$)/, (route) =>
      route.fulfill({
        status: 200, contentType: 'application/json',
        body: JSON.stringify({ content: [], totalElements: 0, totalPages: 0, page: 0, size: 25 }),
      })
    )
    await page.route(/\/health\/nas/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'UP' }) })
    )
    await page.route(/\/api\/admin\/users(\?|$)/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) })
    )
  }
}

test.describe('Login page', () => {
  test('shows login form at /login', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByText('HomeVault')).toBeVisible()
    await expect(page.getByPlaceholder('admin')).toBeVisible()
    await expect(page.getByPlaceholder('••••••••')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Войти' })).toBeVisible()
  })

  test('shows validation error when submitting empty form', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Войти' }).click()
    await expect(page.getByText('Введите логин и пароль')).toBeVisible()
  })

  test('admin is redirected to /admin/users after login', async ({ page }) => {
    await mockLogin(ADMIN_RESPONSE)({ page })
    await page.goto('/login')
    await page.getByPlaceholder('admin').fill('admin')
    await page.getByPlaceholder('••••••••').fill('admin')
    await page.getByRole('button', { name: 'Войти' }).click()
    await expect(page).toHaveURL('/admin/users')
  })

  test('user is redirected to /files after login', async ({ page }) => {
    await mockLogin(USER_RESPONSE)({ page })
    await page.goto('/login')
    await page.getByPlaceholder('admin').fill('john')
    await page.getByPlaceholder('••••••••').fill('secret123')
    await page.getByRole('button', { name: 'Войти' }).click()
    await expect(page).toHaveURL('/files')
  })

  test('shows error on invalid credentials (401)', async ({ page }) => {
    await page.route('**/api/auth/login', (route) =>
      route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Unauthorized' }) })
    )
    await page.goto('/login')
    await page.getByPlaceholder('admin').fill('admin')
    await page.getByPlaceholder('••••••••').fill('wrongpass')
    await page.getByRole('button', { name: 'Войти' }).click()
    await expect(page.getByText('Неверный логин или пароль')).toBeVisible()
    await expect(page).toHaveURL('/login')
  })

  test('unauthenticated user is redirected from /files to /login', async ({ page }) => {
    await page.goto('/files')
    await expect(page).toHaveURL('/login')
  })

  test('unauthenticated user is redirected from /admin/users to /login', async ({ page }) => {
    await page.goto('/admin/users')
    await expect(page).toHaveURL('/login')
  })
})
