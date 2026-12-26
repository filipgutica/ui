import { fileURLToPath } from 'node:url'

import { expect, test } from '@playwright/test'

import type { Page } from '@playwright/test'

// Headless Chromium hides scrollbars, so these checks bring back the classic bar that takes up width.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] }, viewport: { width: 1280, height: 400 } })

// The docs dev server serves this fixture through Vite's /@fs/ route, so it uses the real components.
const fixture = `/@fs${fileURLToPath(new URL('./fixtures/site.html', import.meta.url))}`

const scrollers = [
  { name: 'rail', url: `${fixture}?long`, selector: '.fg-site-rail__content' },
  { name: 'rail with Find', url: `${fixture}?long&find`, selector: '.fg-site-rail__nav' },
  { name: 'contents list beside the column', url: `${fixture}?long&contents`, selector: '.fg-site-contents__content' },
  { name: 'docs site rail', url: '/#/components/tabs', selector: '.docs-rail .fg-site-rail__nav' },
]

/** The scroller's bar, beside the bar of a plain scroller and the colours that the theme asks for. */
const readBar = (page: Page, selector: string) => page.locator(selector).evaluate((element) => {
  const barWidth = (scroller: HTMLElement) => scroller.offsetWidth - scroller.clientWidth
  const plain = document.createElement('div')
  plain.style.cssText = 'width: 100px; height: 50px; overflow-y: scroll; scrollbar-color: var(--color-border) transparent'
  document.body.append(plain)
  const plainWidth = barWidth(plain)
  const themed = getComputedStyle(plain).scrollbarColor
  plain.remove()
  const { scrollbarColor, scrollbarWidth } = getComputedStyle(element)
  return { scrolls: element.scrollHeight > element.clientHeight, width: barWidth(element as HTMLElement), plainWidth, themed, scrollbarColor, scrollbarWidth }
})

for (const { name, url, selector } of scrollers) {
  test(`draws a thin scrollbar in the theme's colours in the ${name}`, async ({ page }) => {
    await page.goto(url)
    await expect(page.locator(selector)).toBeVisible()
    const colors = new Set<string>()
    for (const dark of [false, true]) {
      await page.evaluate(on => document.documentElement.classList.toggle('dark', on), dark)
      const bar = await readBar(page, selector)
      expect(bar.scrolls).toBe(true)
      expect(bar.width, 'a classic bar shows').toBeGreaterThan(0)
      expect(bar.width, 'narrower than the browser default').toBeLessThan(bar.plainWidth)
      expect(bar.scrollbarWidth).toBe('thin')
      expect(bar.scrollbarColor).toBe(bar.themed)
      colors.add(bar.scrollbarColor)
    }
    expect(colors.size, 'light and dark differ').toBe(2)
  })
}

test('keeps the system\'s scrollbar colours in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(`${fixture}?long`)
  const bar = await readBar(page, '.fg-site-rail__content')
  expect(bar.width).toBeGreaterThan(0)
  expect(bar.scrollbarColor).toBe('auto')
})

test('the docs page has the same scrollbar', async ({ page }) => {
  await page.goto('/#/components/tabs')
  await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'thin')
  expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth)).toBeGreaterThan(0)
  // The colour inherits and the width does not, so a table that scrolls inside the page keeps the browser's own bar.
  await expect(page.locator('.api-table-wrap').first()).toHaveCSS('scrollbar-color', 'auto')
})
