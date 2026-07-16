import { expect, test as base, type Page } from '@playwright/test'

export type DemoRole = 'admin' | 'manager' | 'sales'

const accounts: Record<DemoRole, { email: string; password: string }> = {
  admin: { email: 'admin@smartsales.demo', password: 'Admin123!' },
  manager: { email: 'manager@smartsales.demo', password: 'Manager123!' },
  sales: { email: 'sales@smartsales.demo', password: 'Sales123!' },
}

type Fixtures = {
  loginAs: (role: DemoRole) => Promise<void>
}

export const test = base.extend<Fixtures>({
  loginAs: async ({ page }, provide) => {
    await provide(async (role) => {
      const account = accounts[role]
      await page.goto('/login')
      await waitForHydration(page)
      await page.getByLabel('邮箱').fill(account.email)
      await page.getByLabel('密码').fill(account.password)
      await page.getByRole('button', { name: '登录工作台' }).click()
      await expect(page).toHaveURL(/\/dashboard$/)
    })
  },
})

export { expect }

export function uniqueSuffix(testTitle: string) {
  const readable = testTitle.replace(/[^a-zA-Z0-9]+/g, '').slice(0, 12) || 'journey'
  return `${readable}-${Date.now().toString(36)}`
}

export async function firstCustomerPath(page: Page) {
  await page.goto('/customers')
  const link = page.locator('main a[href^="/customers/"]:not([href="/customers/new"]):visible').first()
  await expect(link).toBeVisible()
  const path = await link.getAttribute('href')
  if (!path) throw new Error('没有找到可访问的客户详情链接')
  return path
}

export async function waitForHydration(page: Page) {
  await expect(page.locator('[data-hydration-marker="true"]')).toBeAttached()
}

export async function expectNoBodyOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
}

export async function deleteCustomer(page: Page, customerPath: string) {
  const customerId = customerPath.split('/').filter(Boolean).at(-1)
  if (customerId) await deleteApiResource(page, `/api/customers/${customerId}`)
}

export async function deleteApiResource(page: Page, path: string) {
  const response = await page.request.delete(path, {
    headers: { origin: new URL(page.url()).origin },
  })
  expect(response.status(), await response.text()).toBe(200)
}
