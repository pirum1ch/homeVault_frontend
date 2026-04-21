import { test, expect } from '@playwright/test'
import { setAuth, ADMIN_USER, REGULAR_USER } from './helpers'

test.describe('Profile page', () => {
  test('shows username and role for admin', async ({ page }) => {
    await setAuth(page, ADMIN_USER)

    await page.goto('/profile')
    await expect(page.getByText('admin', { exact: true })).toBeVisible()
    await expect(page.getByText('ADMIN', { exact: true })).toBeVisible()
  })

  test('shows username and role for regular user', async ({ page }) => {
    await setAuth(page, REGULAR_USER)

    await page.goto('/profile')
    await expect(page.getByText('john', { exact: true })).toBeVisible()
    await expect(page.getByText('USER', { exact: true })).toBeVisible()
  })

  test('shows theme buttons', async ({ page }) => {
    await setAuth(page, ADMIN_USER)

    await page.goto('/profile')
    await expect(page.getByText(/Тёмная/)).toBeVisible()
    await expect(page.getByText(/Светлая/)).toBeVisible()
    await expect(page.getByText(/Авто/)).toBeVisible()
  })

  test('shows page size buttons', async ({ page }) => {
    await setAuth(page, ADMIN_USER)

    await page.goto('/profile')
    await expect(page.getByRole('button', { name: '10', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '25', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '50', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '100', exact: true })).toBeVisible()
  })

  test('logout button clears session and redirects to /login', async ({ page }) => {
    await setAuth(page, ADMIN_USER)

    await page.goto('/profile')
    await page.getByRole('button', { name: 'Выйти из аккаунта' }).click()
    await expect(page).toHaveURL('/login')

    const token = await page.evaluate(() => localStorage.getItem('token'))
    const user = await page.evaluate(() => localStorage.getItem('user'))
    expect(token).toBeNull()
    expect(user).toBeNull()
  })

  test('selecting light theme persists to localStorage', async ({ page }) => {
    await setAuth(page, ADMIN_USER)

    await page.goto('/profile')
    await page.getByRole('button', { name: /Светлая/ }).click()

    const theme = await page.evaluate(() => localStorage.getItem('theme'))
    expect(theme).toBe('"light"')
  })

  test('selecting page size 50 persists to localStorage', async ({ page }) => {
    await setAuth(page, ADMIN_USER)

    await page.goto('/profile')
    await page.getByRole('button', { name: '50' }).click()

    const pageSize = await page.evaluate(() => localStorage.getItem('pageSize'))
    expect(pageSize).toBe('50')
  })
})
