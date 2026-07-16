import { expect, test, uniqueSuffix, waitForHydration } from './fixtures'

test('admin creates a team member and receives the one time password', async ({ page, loginAs }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium')
  const suffix = uniqueSuffix(testInfo.title)
  const fullName = `测试成员 ${suffix}`

  await loginAs('admin')
  await page.goto('/team')
  await waitForHydration(page)
  await page.getByRole('button', { name: '添加成员' }).click()
  await page.getByLabel('姓名').fill(fullName)
  await page.getByLabel('邮箱').fill(`member-${suffix}@example.test`)
  await page.getByLabel('角色', { exact: true }).selectOption('sales')
  await page.getByLabel('初始密码').fill('Member123!')
  await page.getByRole('button', { name: '创建成员' }).click()

  await expect(page.getByText('账户创建成功。请安全地将初始密码交给成员，并要求首次登录后修改。')).toBeVisible()
  await expect(page.getByText('Member123!')).toBeVisible()
  await page.getByRole('button', { name: '完成' }).click()
  await expect(page.getByText(fullName)).toBeVisible()
})
