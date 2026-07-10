import { deleteApiResource, deleteCustomer, expect, expectNoBodyOverflow, test, uniqueSuffix, waitForHydration } from './fixtures'

test('mobile sales journey stays within a 390 pixel viewport', async ({ page, loginAs }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile')
  const suffix = uniqueSuffix(testInfo.title)
  const customerName = `移动客户 ${suffix}`
  const taskTitle = `移动任务 ${suffix}`

  await page.goto('/login')
  await waitForHydration(page)
  await expectNoBodyOverflow(page)
  await loginAs('sales')
  await expectNoBodyOverflow(page)

  await page.goto('/customers/new')
  await waitForHydration(page)
  await page.getByLabel(/客户名称/).fill(customerName)
  await page.getByLabel('公司名称').fill(`移动测试公司 ${suffix}`)
  await page.getByRole('button', { name: '创建客户' }).click()
  await expect(page).toHaveURL(/\/customers\/[0-9a-f-]+$/)
  const customerPath = new URL(page.url()).pathname
  const customerId = customerPath.split('/').at(-1)!
  await expectNoBodyOverflow(page)

  await page.goto(`${customerPath}?tab=follow-ups`)
  await waitForHydration(page)
  await page.getByRole('button', { name: '记录跟进' }).click()
  await page.getByLabel('跟进内容').fill(`移动端跟进 ${suffix}`)
  await page.getByRole('button', { name: '保存跟进' }).click()
  await expect(page.getByText(`移动端跟进 ${suffix}`)).toBeVisible()
  await expectNoBodyOverflow(page)

  await page.goto('/tasks')
  await waitForHydration(page)
  await page.getByRole('button', { name: '新建任务' }).click()
  await page.getByLabel('任务标题').fill(taskTitle)
  await page.getByLabel('关联客户').selectOption(customerId)
  await page.getByRole('button', { name: '保存任务' }).click()
  await expect(page.getByText(taskTitle)).toBeVisible()
  await expectNoBodyOverflow(page)

  await page.goto('/opportunities')
  await waitForHydration(page)
  const mobileStage = page.getByLabel('选择商机阶段')
  const activeStage = await mobileStage.locator('option').evaluateAll((options) =>
    options.find((option) => !/[（(]0[）)]/.test(option.textContent ?? ''))?.getAttribute('value'),
  )
  expect(activeStage).toBeTruthy()
  await mobileStage.selectOption(activeStage!)
  const stageSelect = page.locator('select[aria-label^="移动商机"]:visible').first()
  await expect(stageSelect).toBeVisible()
  const stageLabel = await stageSelect.getAttribute('aria-label')
  expect(stageLabel).toBeTruthy()
  const targetStage = ({
    initial: 'discovery',
    discovery: 'proposal',
    proposal: 'negotiation',
    negotiation: 'won',
    won: 'initial',
    lost: 'initial',
  } as const)[activeStage as 'initial' | 'discovery' | 'proposal' | 'negotiation' | 'won' | 'lost']
  const responsePromise = page.waitForResponse((response) =>
    response.request().method() === 'PATCH' && response.url().includes('/api/opportunities/'),
  )
  await stageSelect.selectOption(targetStage)
  const response = await responsePromise
  expect(response.status(), await response.text()).toBe(200)
  await mobileStage.selectOption(targetStage)
  await expect(page.locator(`select[aria-label="${stageLabel}"]:visible`)).toHaveValue(targetStage)
  await expectNoBodyOverflow(page)

  const tasks = await (await page.request.get('/api/tasks?view=mine&page_size=100')).json() as { data: Array<{ id: string; title: string }> }
  const task = tasks.data.find((item) => item.title === taskTitle)
  if (task) await deleteApiResource(page, `/api/tasks/${task.id}`)
  await deleteCustomer(page, customerPath)
})
