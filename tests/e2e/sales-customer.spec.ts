import { deleteCustomer, expect, test, uniqueSuffix, waitForHydration } from './fixtures'

test('sales creates a customer and a contact through the complete workspace', async ({ page, loginAs }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium')
  const suffix = uniqueSuffix(testInfo.title)
  const customerName = `端到端客户 ${suffix}`
  const contactName = `联系人 ${suffix}`
  let customerPath = ''

  await loginAs('sales')
  await page.goto('/customers/new')
  await waitForHydration(page)
  await page.getByLabel(/客户名称/).fill(customerName)
  await page.getByLabel('公司名称').fill(`测试公司 ${suffix}`)
  await page.getByLabel('客户来源').fill('端到端测试')
  await page.getByRole('button', { name: '创建客户' }).click()
  await expect(page).toHaveURL(/\/customers\/[0-9a-f-]+$/)
  customerPath = new URL(page.url()).pathname
  await expect(page.getByRole('heading', { name: customerName })).toBeVisible()

  await page.getByRole('link', { name: '联系人' }).click()
  await waitForHydration(page)
  await page.getByRole('button', { name: '添加联系人' }).click()
  await page.getByLabel(/姓名/).fill(contactName)
  await page.getByLabel('职位').fill('采购负责人')
  await page.getByLabel('电话').fill('13800138000')
  await page.getByRole('button', { name: '保存联系人' }).click()
  await expect(page.getByText(contactName)).toBeVisible()

  await deleteCustomer(page, customerPath)
})
