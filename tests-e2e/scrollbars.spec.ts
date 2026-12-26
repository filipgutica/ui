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

/** The scroller's bar, beside the bar of a plain scroller on the same page. */
const readBar = (page: Page, selector: string) => page.locator(selector).evaluate((element) => {
  const barWidth = (scroller: HTMLElement) => scroller.offsetWidth - scroller.clientWidth
  const plain = document.createElement('div')
  plain.style.cssText = 'width: 100px; height: 50px; overflow-y: scroll; background: var(--color-bg)'
  document.body.append(plain)
  const plainWidth = barWidth(plain)
  const background = getComputedStyle(plain).backgroundColor
  plain.remove()

  // Paint each colour over the page's background, so a translucent thumb is measured as it looks.
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  const luminance = (...layers: string[]) => {
    for (const layer of layers) {
      context.fillStyle = layer
      context.fillRect(0, 0, 1, 1)
    }
    const [red = 0, green = 0, blue = 0] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
      const value = channel / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const { scrollbarColor, scrollbarWidth } = getComputedStyle(element)
  const [, thumb, track] = /^(.+\)) (.+\))$/.exec(scrollbarColor) ?? []
  const [light = 0, dark = 0] = [luminance(background, thumb ?? background), luminance(background)].sort((a, b) => b - a)
  return {
    scrolls: element.scrollHeight > element.clientHeight,
    width: barWidth(element as HTMLElement),
    plainWidth,
    scrollbarColor,
    scrollbarWidth,
    track,
    contrast: (light + 0.05) / (dark + 0.05),
  }
})

for (const { name, url, selector } of scrollers) {
  test(`draws a thin scrollbar in the theme's colours in the ${name}`, async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      await page.goto(url)
      await expect(page.locator(selector)).toBeVisible()
      const bar = await readBar(page, selector)
      expect(bar.scrolls).toBe(true)
      expect(bar.width, 'a classic bar shows').toBeGreaterThan(0)
      expect(bar.width, 'narrower than the browser default').toBeLessThan(bar.plainWidth)
      expect(bar.scrollbarWidth).toBe('thin')
      expect(bar.track).toBe('rgba(0, 0, 0, 0)')
      expect(bar.contrast, `${colorScheme} thumb on the page`).toBeGreaterThanOrEqual(3)
    }
  })

  test(`keeps the system's scrollbar colours in forced colors in the ${name}`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto(url)
    await expect(page.locator(selector)).toBeVisible()
    const bar = await readBar(page, selector)
    expect(bar.width).toBeGreaterThan(0)
    expect(bar.scrollbarColor).toBe('auto')
  })
}

test('the docs page has the same scrollbar', async ({ page }) => {
  await page.goto('/#/components/tabs')
  await expect(page.locator('html')).toHaveCSS('scrollbar-width', 'thin')
  expect(await page.evaluate(() => innerWidth - document.documentElement.clientWidth)).toBeGreaterThan(0)
})
