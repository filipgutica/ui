import { fileURLToPath } from 'node:url'

import { expect, test } from '@playwright/test'

// A docs page with a definition list. The chromium-font-24 and chromium-font-32
// projects run this file with a larger browser default text size.
const fixture = `/@fs${fileURLToPath(new URL('./fixtures/site.html', import.meta.url))}`

test('stacks definitions when large text leaves the definitions too little room', async ({ page }, testInfo) => {
  const fontSize = testInfo.project.metadata.defaultFontSize ?? 16
  await page.setViewportSize({ width: 860, height: 900 })
  await page.goto(fixture)
  await expect(page.locator('html')).toHaveCSS('font-size', `${fontSize}px`)

  const columns = await page.locator('.fg-site-definitions').evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)
  // 42.5rem is 680px at 16px, 1020px at 24px, and 1360px at 32px.
  expect(columns).toBe(fontSize * 42.5 < 860 ? 2 : 1)
})
