import { fileURLToPath } from 'node:url'

import { expect, test } from '@playwright/test'

// The design system site's project name and five links, on a page that uses the docs shell.
const fixture = `/@fs${fileURLToPath(new URL('./fixtures/site.html', import.meta.url))}?pages&find`

for (const width of [320, 390]) {
  test(`fits the project switcher and its menu at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto(fixture)
    await page.evaluate(() => document.fonts.ready)

    const projects = page.locator('.fg-site-projects')
    const summary = projects.locator('summary')
    const menu = page.getByRole('navigation', { name: 'Projects', exact: true })
    await expect(page.locator('html')).toHaveCSS('font-size', `${testInfo.project.metadata.defaultFontSize ?? 16}px`)
    await expect(summary).toHaveAccessibleName('Project: Design system')
    // The "~/" project prefix stays on one line when the name wraps.
    const prefix = await summary.evaluate(element => {
      const { height, lineHeight } = getComputedStyle(element, '::before')
      return { height: parseFloat(height), lineHeight: parseFloat(lineHeight) }
    })
    expect.soft(prefix.height, 'the ~/ prefix height').toBeLessThanOrEqual(prefix.lineHeight * 1.2)

    const pageWidths = () => page.evaluate(() => {
      const { scrollWidth, clientWidth } = document.documentElement
      return { scrollWidth, clientWidth }
    })
    await expect(menu).toBeHidden()
    expect.soft(await pageWidths(), 'with the projects menu closed').toEqual({ scrollWidth: width, clientWidth: width })
    for (const control of [projects, summary]) {
      const { x, width: controlWidth } = (await control.boundingBox())!
      expect.soft(x).toBeGreaterThanOrEqual(0)
      expect.soft(x + controlWidth).toBeLessThanOrEqual(width)
    }

    await summary.click()
    await expect(menu).toBeVisible()
    expect.soft(await pageWidths(), 'with the projects menu open').toEqual({ scrollWidth: width, clientWidth: width })
    const { x, width: menuWidth } = (await menu.boundingBox())!
    expect(x).toBeGreaterThanOrEqual(0)
    expect(x + menuWidth).toBeLessThanOrEqual(width)
  })
}

test('keeps the standalone header usable in a shrink-to-fit parent', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/')

  const header = page.getByRole('banner')
  const summary = header.locator('summary')
  const links = header.getByRole('navigation', { name: 'Site links', exact: true })
  const menu = header.getByRole('navigation', { name: 'Projects', exact: true })
  await summary.click()
  await expect(menu).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  const linksWidth = (await links.boundingBox())!.width
  const menuWidth = (await menu.boundingBox())!.width
  await header.evaluate(element => {
    const wrapper = document.createElement('div')
    wrapper.style.display = 'inline-block'
    element.before(wrapper)
    wrapper.append(element)
  })

  const frame = header.locator('.fg-site-header__inner')
  expect.soft((await frame.boundingBox())!.width, 'frame has room for the menu').toBeGreaterThanOrEqual(menuWidth)
  expect.soft((await links.boundingBox())!.width, 'site links retain their width').toBeCloseTo(linksWidth)
  expect((await menu.boundingBox())!.width, 'project menu retains its width').toBeCloseTo(menuWidth)
})
