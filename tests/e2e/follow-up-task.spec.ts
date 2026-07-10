import { deleteApiResource, expect, firstCustomerPath, test, uniqueSuffix, waitForHydration } from './fixtures'

test('sales records a follow up and creates a linked task', async ({ page, loginAs }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium')
  const suffix = uniqueSuffix(testInfo.title)
  const followUpText = `确认实施范围 ${suffix}`
  const taskTitle = `发送实施计划 ${suffix}`

  await loginAs('sales')
  const customerPath = await firstCustomerPath(page)
  const customerId = customerPath.split('/').at(-1)!
  await page.goto(`${customerPath}?tab=follow-ups`)
  await waitForHydration(page)
  await page.getByRole('button', { name: '记录跟进' }).click()
  await page.getByLabel('跟进内容').fill(followUpText)
  await page.getByLabel('跟进结果').fill('客户确认进入下一步')
  await page.getByLabel('下一步计划').fill('发送正式计划')
  await page.getByRole('button', { name: '保存跟进' }).click()
  await expect(page.getByText(followUpText)).toBeVisible()

  await page.goto('/tasks')
  await waitForHydration(page)
  await page.getByRole('button', { name: '新建任务' }).click()
  await page.getByLabel('任务标题').fill(taskTitle)
  await page.getByLabel('任务说明').fill('准备客户确认后的实施计划')
  await page.getByLabel('关联客户').selectOption(customerId)
  await page.getByRole('button', { name: '保存任务' }).click()
  await expect(page.getByText(taskTitle)).toBeVisible()

  const followUps = await (await page.request.get(`/api/customers/${customerId}/follow_ups`)).json() as { data: Array<{ id: string; content: string }> }
  const followUp = followUps.data.find((item) => item.content === followUpText)
  if (followUp) await deleteApiResource(page, `/api/follow_ups/${followUp.id}`)
  const tasks = await (await page.request.get('/api/tasks?view=mine&page_size=100')).json() as { data: Array<{ id: string; title: string }> }
  const task = tasks.data.find((item) => item.title === taskTitle)
  if (task) await deleteApiResource(page, `/api/tasks/${task.id}`)
})
