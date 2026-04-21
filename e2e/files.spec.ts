import { test, expect } from '@playwright/test'
import {
  setAuth, ADMIN_USER, REGULAR_USER,
  mockNasUp, mockNasDown, mockFilesPage,
  MOCK_FILES_EMPTY, MOCK_FILES_PAGE1, MOCK_FILES_PAGINATED,
} from './helpers'

test.describe('Files page', () => {
  test('shows empty state when no files', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_EMPTY)

    await page.goto('/files')
    await expect(page.getByText('Нет файлов. Загрузите первый!')).toBeVisible()
  })

  test('shows file list with correct rows', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_PAGE1)

    await page.goto('/files')
    await expect(page.getByText('photo.jpg')).toBeVisible()
    await expect(page.getByText('document.pdf')).toBeVisible()
    await expect(page.getByText('notes.txt')).toBeVisible()
  })

  test('shows total file count in breadcrumb', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_PAGE1)

    await page.goto('/files')
    await expect(page.getByText('3 файла').first()).toBeVisible()
  })

  test('shows NAS warning banner when NAS is DOWN', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasDown(page)
    await mockFilesPage(page, MOCK_FILES_EMPTY)

    await page.goto('/files')
    await expect(page.getByText(/NAS недоступен/)).toBeVisible()
  })

  test('does not show NAS warning when NAS is UP', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_EMPTY)

    await page.goto('/files')
    await expect(page.getByText(/NAS недоступен/)).not.toBeVisible()
  })

  test('upload button is visible', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_EMPTY)

    await page.goto('/files')
    await expect(page.getByRole('button', { name: /Загрузить/ })).toBeVisible()
  })

  test('delete button is disabled when nothing selected', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_PAGE1)

    await page.goto('/files')
    const deleteBtn = page.getByRole('button', { name: /Удалить выбранные/ })
    await expect(deleteBtn).toBeDisabled()
  })

  test('delete button becomes enabled when file is selected', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_PAGE1)

    await page.goto('/files')
    const firstCheckbox = page.locator('tbody input[type=checkbox]').first()
    await firstCheckbox.check()
    const deleteBtn = page.getByRole('button', { name: /Удалить выбранные/ })
    await expect(deleteBtn).toBeEnabled()
    await expect(deleteBtn).toContainText('(1)')
  })

  test('pagination controls appear when multiple pages', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_PAGINATED.page1)

    await page.goto('/files')
    await expect(page.getByRole('button', { name: '2', exact: true })).toBeVisible()
    await expect(page.getByText(/Показано 1–25 из 30/)).toBeVisible()
  })

  test('pagination navigation loads next page', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)

    // Return different data based on page parameter
    await page.route(/\/api\/files(\?|$)/, (route) => {
      const url = new URL(route.request().url())
      const pg = url.searchParams.get('page') ?? '0'
      const data = pg === '0' ? MOCK_FILES_PAGINATED.page1 : MOCK_FILES_PAGINATED.page2
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) })
    })

    await page.goto('/files')
    await expect(page.getByText('file-1.txt')).toBeVisible()

    await page.getByRole('button', { name: '2', exact: true }).click()
    await expect(page.getByText('file-26.txt')).toBeVisible()
    await expect(page.getByText(/Показано 26–30 из 30/)).toBeVisible()
  })

  test('status badges are visible for different statuses', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_PAGE1)

    await page.goto('/files')
    await expect(page.getByText('STORED')).toBeVisible()
    await expect(page.getByText('PENDING')).toBeVisible()
    await expect(page.getByText('RETRYING')).toBeVisible()
  })

  test('regular user can see files page', async ({ page }) => {
    await setAuth(page, REGULAR_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_EMPTY)

    await page.goto('/files')
    await expect(page).toHaveURL('/files')
    await expect(page.getByText('Нет файлов. Загрузите первый!')).toBeVisible()
  })

  test('select all checkbox selects all rows on page', async ({ page }) => {
    await setAuth(page, ADMIN_USER)
    await mockNasUp(page)
    await mockFilesPage(page, MOCK_FILES_PAGE1)

    await page.goto('/files')
    const headerCheckbox = page.locator('thead input[type=checkbox]')
    await headerCheckbox.check()
    const deleteBtn = page.getByRole('button', { name: /Удалить выбранные/ })
    await expect(deleteBtn).toContainText('(3)')
  })
})
