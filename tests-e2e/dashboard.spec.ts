// The dashboard fixture at desktop, phone, and reflow widths. Set DASHBOARD_SHOTS to a folder to save
// comparison screenshots there: run it on the base commit, then on the change.
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

const url = `/@fs${process.cwd()}/tests-e2e/fixtures/dashboard.html`
const shots = process.env.DASHBOARD_SHOTS
// 640px is a 1280px window at 200% zoom, and 320px is the same window at 400%.
const widths = [1280, 640, 390, 320]

const shoot = async (page: Page, name: string) => {
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-${name}.png`, fullPage: true })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the dashboard fits every width and is accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width)
      expect((await new AxeBuilder({ page }).analyze()).violations, `${width}px`).toEqual([])
      await shoot(page, `${colorScheme}-${width}`)
    }
  })
}

test('the dashboard keeps its order and a visible ring for the keyboard', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(url)
  const tile = page.getByRole('button', { name: /^Late/ })
  await tile.focus()
  await page.keyboard.press('Space')
  await expect(tile).toHaveAttribute('aria-pressed', 'true')
  await expect(tile).toHaveCSS('outline-style', 'solid')
  await shoot(page, 'focus-1280')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('tab', { name: 'Board' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Summary' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('button', { name: 'Export' })).toBeDisabled()
})

test('the dashboard keeps its current row in forced colors', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium emulates forced colors')
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(url)
  await expect(page.getByRole('link', { name: 'Overview' })).toHaveCSS('border-inline-start-width', '2px')
  await shoot(page, 'forced-1280')
})
