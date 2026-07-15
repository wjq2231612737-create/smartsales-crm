import { expect, test, waitForHydration } from './fixtures'

test('sales advances an authorized opportunity stage', async ({ page, loginAs }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium')

  await loginAs('sales')
  await page.goto('/opportunities')
  await waitForHydration(page)
  const stageSelect = page.locator('select[aria-label^="移动商机"]:visible').first()
  await expect(stageSelect).toBeVisible()
  const label = await stageSelect.getAttribute('aria-label')
  expect(label).toBeTruthy()
  const current = await stageSelect.inputValue()
  const target = current === 'initial' ? 'discovery' : current === 'discovery' ? 'proposal' : 'negotiation'
  const responsePromise = page.waitForResponse((response) =>
    response.request().method() === 'PATCH' && response.url().includes('/api/opportunities/'),
  )
  await stageSelect.selectOption(target)
  const response = await responsePromise
  expect(response.status(), await response.text()).toBe(200)
  await expect(page.locator(`select[aria-label="${label}"]:visible`)).toHaveValue(target)
})
