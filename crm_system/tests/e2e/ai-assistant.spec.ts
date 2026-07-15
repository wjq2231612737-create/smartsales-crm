import { expect, firstCustomerPath, test, waitForHydration } from './fixtures'

test('AI suggestion uses a fixed response and requires confirmation before filling', async ({ page, loginAs }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium')

  await page.route('**/api/ai/follow_up_suggestion', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          currentSituation: '客户已经完成产品演示。',
          mainRisks: '预算审批时间仍待确认。',
          nextAction: '发送分阶段报价并确认审批人。',
          suggestedScript: '您好，我整理了分阶段方案，想和您确认审批节奏。',
        },
        meta: { request_id: 'e2e-fixed-response' },
      }),
    })
  })

  await loginAs('sales')
  const customerPath = await firstCustomerPath(page)
  await page.goto(`${customerPath}?tab=ai`)
  await waitForHydration(page)
  await page.getByRole('button', { name: '生成跟进建议' }).click()
  await expect(page.getByText('预算审批时间仍待确认。')).toBeVisible()
  await page.getByRole('button', { name: '填入跟进记录' }).click()
  await expect(page.getByRole('heading', { name: '确认使用 AI 草稿' })).toBeVisible()
  await page.getByRole('button', { name: '确认并打开表单' }).click()
  await expect(page.getByRole('heading', { name: '记录客户跟进' })).toBeVisible()
  await expect(page.getByLabel('跟进内容')).toContainText('客户已经完成产品演示。')
  await expect(page.getByLabel('下一步计划')).toHaveValue('发送分阶段报价并确认审批人。')
})
