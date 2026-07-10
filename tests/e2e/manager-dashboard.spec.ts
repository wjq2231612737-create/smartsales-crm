import { expect, test, waitForHydration } from './fixtures'

test('manager sees organization metrics and team data', async ({ page, loginAs }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium')

  await loginAs('manager')
  await expect(page.getByText('客户总数').locator('..').getByText('30')).toBeVisible()
  await page.goto('/team')
  await waitForHydration(page)
  await expect(page.getByRole('heading', { name: '团队管理' })).toBeVisible()
  await expect(page.getByText('admin@smartsales.demo')).toBeVisible()
  await expect(page.getByText('sales@smartsales.demo')).toBeVisible()
})

test('sales cannot open a customer owned by the manager', async ({ page, loginAs }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium')

  await loginAs('manager')
  await page.goto('/customers')
  await waitForHydration(page)
  const managerRow = page.getByRole('row').filter({ hasText: '王经理' }).first()
  const restrictedName = (await managerRow.getByRole('link').first().textContent())?.trim()
  const restrictedPath = await managerRow.getByRole('link').first().getAttribute('href')
  expect(restrictedPath).toMatch(/^\/customers\/[0-9a-f-]+$/)

  await page.context().clearCookies()
  await loginAs('sales')
  const response = await page.request.get(`/api${restrictedPath}`)
  expect(response.status()).toBe(404)
  const body = await response.text()
  expect(body).toContain('NOT_FOUND')
  if (restrictedName) expect(body).not.toContain(restrictedName)
})
