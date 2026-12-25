import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import type { Locator, Page } from '@playwright/test'

const url = '/#/examples/task-list'
const row = (page: Page, title = 'Book the dentist') => page.locator('[data-task]').filter({ hasText: title })
const check = (page: Page, title = 'Book the dentist') => page.getByRole('checkbox', { name: title, exact: true })
const edit = (page: Page, title = 'Book the dentist') => row(page, title).locator('.fg-task-row__edit')
const archive = (page: Page) => row(page).getByRole('button', { name: 'Archive', exact: true })
const end = (page: Page) => row(page).locator('.fg-row-actions__end')
const menu = (page: Page) => page.getByRole('menu', { name: 'Actions for Book the dentist', exact: true })
const content = (page: Page) => row(page).locator('.fg-row-actions__content')

interface Drag { by: [number, number], from?: number, hold?: number, back?: number, release?: boolean }

/**
 * Drags one finger from `from` px into the element. Chromium gets real touches, so its own scrolling
 * and click-on-release take part. Playwright cannot drag a finger in WebKit, so there it sends the
 * same pointer events itself, and the click that follows a finger that did not travel.
 */
const drag = async (page: Page, target: Locator, { by: [dx, dy], from = 100, hold = 0, back = 0, release = true }: Drag) => {
  await target.scrollIntoViewIfNeeded()
  const box = (await target.boundingBox())!
  const [x, y] = [box.x + from, box.y + box.height / 2]
  const steps = [1, 2, 3, 4, 5, 6, 7, 8].map(step => [x + dx * step / 8, y + dy * step / 8] as const)
  if (back) steps.push([x + dx - back / 2, y + dy], [x + dx - back, y + dy])
  if (page.context().browser()?.browserType().name() === 'chromium') {
    const touch = await page.context().newCDPSession(page)
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', points: { x: number, y: number }[]) =>
      touch.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await send('touchStart', [{ x, y }])
    if (hold) await page.waitForTimeout(hold)
    if (dx || dy) for (const [px, py] of steps) await send('touchMove', [{ x: px, y: py }])
    if (release) await send('touchEnd', [])
    return
  }
  await target.evaluate(async (element, { x, y, steps, hold, moves, release }) => {
    const start = document.elementFromPoint(x, y) ?? element
    const send = (type: string, clientX: number, clientY: number) => start.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX, clientY,
    }))
    send('pointerdown', x, y)
    if (hold) await new Promise(resolve => setTimeout(resolve, hold))
    if (moves) for (const [px, py] of steps) send('pointermove', px!, py!)
    if (!release) return
    send('pointerup', x, y)
    if (!moves) start.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
  }, { x, y, steps, hold, moves: Boolean(dx || dy), release })
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test.beforeEach(({ page }) => page.goto(url))

  test('completes and reopens on a right swipe, with undo, and leaves the next tap alone', async ({ page }) => {
    await drag(page, edit(page), { by: [200, 6] })
    await expect(check(page)).toBeChecked()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.locator('.task-list-example > [role="status"]')).toHaveText('Completed Book the dentist')
    await drag(page, edit(page), { by: [200, 0] })
    await expect(check(page)).not.toBeChecked()
    await page.getByRole('button', { name: 'Undo', exact: true }).tap()
    await expect(check(page)).toBeChecked()

    await drag(page, edit(page), { by: [200, 0] })
    await edit(page).tap()
    await expect(page.getByRole('dialog', { name: 'Edit task' }), 'a tap right after a swipe still opens the task').toBeVisible()
  })

  test('toggles once when a swipe starts on the check, even if a click trails it', async ({ page }) => {
    await drag(page, check(page), { by: [200, 0], from: 22 })
    await check(page).evaluate(element => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })))
    await expect(check(page)).toBeChecked()
    await check(page).tap()
    await expect(check(page), 'only the trailing click is swallowed').not.toBeChecked()
  })

  test('drops the gesture when a second finger lands anywhere', async ({ page }) => {
    await drag(page, edit(page), { by: [200, 0], release: false })
    await expect(row(page).locator('.fg-row-actions__commit')).toHaveAttribute('data-armed')
    await page.getByRole('heading', { level: 1 }).evaluate(element => element.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, pointerId: 99, pointerType: 'touch', isPrimary: false })))
    await expect(content(page)).not.toHaveAttribute('style', /translate/)
    await edit(page).evaluate(element => element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', isPrimary: true })))
    await expect(check(page)).not.toBeChecked()
  })

  for (const landing of ['the next row', 'the heading'] as const) {
    test(`does nothing when two real fingers touch a row and ${landing}, and leaves the next tap alone`, async ({ page, browserName }) => {
      test.skip(browserName !== 'chromium', 'WebKit has no real touch input under test')
      const other = landing === 'the heading'
        ? page.getByRole('heading', { level: 1 })
        : page.locator('[data-task]').filter({ hasNotText: 'Book the dentist' }).first().locator('.fg-task-row__edit')
      await edit(page).scrollIntoViewIfNeeded()
      const [first, second] = [(await edit(page).boundingBox())!, (await other.boundingBox())!]
      const [x, y] = [first.x + 60, first.y + first.height / 2]
      const finger = { x: second.x + 60, y: second.y + second.height / 2, id: 2 }
      expect(finger.y, 'the second finger is on screen').toBeGreaterThan(0)
      const checked = page.getByRole('checkbox', { checked: true })
      const before = await checked.count()
      const session = await page.context().newCDPSession(page)
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: { x: number, y: number, id: number }[]) =>
        session.send('Input.dispatchTouchEvent', { type, touchPoints })
      const untouched = async () => {
        await expect(page.getByRole('menu')).toHaveCount(0)
        await expect(page.getByRole('dialog')).toBeHidden()
        await expect(page.locator('.fg-row-actions__content[style*="translate"]')).toHaveCount(0)
        await expect(checked).toHaveCount(before)
      }

      // Mid-swipe, past the threshold.
      await touch('touchStart', [{ x, y, id: 1 }])
      for (const dx of [20, 60, 100, 150]) await touch('touchMove', [{ x: x + dx, y, id: 1 }])
      await expect(row(page).locator('.fg-row-actions__commit')).toHaveAttribute('data-armed')
      await touch('touchStart', [{ x: x + 150, y, id: 1 }, finger])
      await touch('touchEnd', [])
      await untouched()

      // Mid-press, and both at once: neither row opens its menu.
      await touch('touchStart', [{ x, y, id: 1 }])
      await touch('touchStart', [{ x, y, id: 1 }, finger])
      await page.waitForTimeout(650)
      await touch('touchEnd', [])
      await untouched()
      await touch('touchStart', [{ x, y, id: 1 }, finger])
      await page.waitForTimeout(650)
      await touch('touchEnd', [])
      await untouched()

      await check(page).tap()
      await expect(check(page)).toBeChecked()
    })
  }

  test('leaves the row\'s own open menu alone', async ({ page }) => {
    await row(page).getByRole('button', { name: 'More actions for Book the dentist' }).tap()
    const item = page.getByRole('menuitem', { name: 'Edit' })
    await drag(page, item, { by: [-60, 0], from: 80, release: false })
    await expect(content(page)).not.toHaveAttribute('style', /translate/)
    await item.dispatchEvent('contextmenu')
    // By attribute: a second menu would hide this one from role queries.
    await expect(page.locator('[role="menu"]')).toHaveCount(1)
    await expect(menu(page)).toHaveCount(0)
  })

  test('does nothing when a right swipe is short or taken back', async ({ page }) => {
    await drag(page, edit(page), { by: [60, 0] })
    await drag(page, edit(page), { by: [200, 0], back: 160 })
    await expect(content(page)).not.toHaveAttribute('style', /translate/)
    await expect(check(page)).not.toBeChecked()
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('only reveals Archive on a full left swipe, and archives on a tap', async ({ page }) => {
    await check(page).tap()
    await expect(end(page)).toHaveAttribute('inert')
    await drag(page, edit(page), { by: [-280, 0], from: 290 })
    await expect(archive(page)).toBeInViewport({ ratio: 1 })
    expect((await archive(page).boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await expect(row(page)).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

    await archive(page).tap()
    await expect(row(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Show archived (1)' }).tap()
    await row(page).getByRole('button', { name: 'More actions for Book the dentist' }).tap()
    await page.getByRole('menuitem', { name: 'Restore' }).tap()
    await page.getByRole('button', { name: 'Back to all tasks' }).tap()
    await expect(check(page), 'a restored task keeps its done state').toBeChecked()
  })

  test('closes a revealed row on a row tap, an outside tap, Escape, and a swipe back', async ({ page }) => {
    const reveal = async () => {
      await drag(page, edit(page), { by: [-150, 0], from: 290 })
      await expect(archive(page)).toBeInViewport({ ratio: 1 })
    }
    await reveal()
    await edit(page).tap({ position: { x: 150, y: 20 } })
    await expect(end(page)).toHaveAttribute('inert')
    await expect(page.getByRole('dialog'), 'the tap that closes the row does not also edit').toBeHidden()

    await reveal()
    await page.getByRole('heading', { level: 1 }).dispatchEvent('pointerdown')
    await expect(end(page)).toHaveAttribute('inert')

    await reveal()
    await page.keyboard.press('Escape')
    await expect(end(page)).toHaveAttribute('inert')

    await reveal()
    await drag(page, content(page), { by: [240, 0], from: 110 })
    await expect(end(page)).toHaveAttribute('inert')
    await expect(check(page), 'swiping back only closes').not.toBeChecked()
  })

  test('leaves screen-edge swipes to the browser', async ({ page }) => {
    const box = (await content(page).boundingBox())!
    await drag(page, content(page), { by: [250, 0], from: 20 - box.x })
    await expect(check(page)).not.toBeChecked()
  })

  test('opens the menu on a long press, not the task, and runs an action from it', async ({ page }) => {
    await drag(page, edit(page), { by: [0, 0], hold: 650 })
    await expect(menu(page)).toBeVisible()
    await expect(menu(page).getByRole('menuitem')).toHaveText(['Edit', 'Complete', 'Archive'])
    await expect(page.getByRole('dialog')).toBeHidden()
    const box = (await menu(page).boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)

    await menu(page).getByRole('menuitem', { name: 'Edit' }).tap()
    await expect(page.getByRole('dialog', { name: 'Edit task' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(edit(page)).toBeFocused()
  })

  test('keeps a long press through a small finger wobble', async ({ page }) => {
    await drag(page, edit(page), { by: [4, 4], release: false })
    await expect(menu(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(menu(page)).toBeHidden()
  })

  test('scrolls the page from a row without swiping it or opening the menu', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'WebKit has no real touch input under test')
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto' })
    await edit(page).scrollIntoViewIfNeeded()
    const before = await page.evaluate(() => window.scrollY)
    await drag(page, edit(page), { by: [8, -240] })
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 100)
    await page.waitForTimeout(600)
    await expect(menu(page)).toBeHidden()
    await expect(check(page)).not.toBeChecked()
    await expect(content(page)).not.toHaveAttribute('style', /translate/)
  })

  test('moves a swiped row at once under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await drag(page, edit(page), { by: [-150, 0], from: 290 })
    await expect(archive(page)).toBeVisible()
    await expect(content(page)).toHaveCSS('transition-duration', '0s')
  })
})

test('opens the menu from the keyboard and a right click, and returns focus', async ({ page }) => {
  await page.goto(url)
  await edit(page).focus()
  await page.keyboard.press('Shift+F10')
  await expect(menu(page)).toBeVisible()
  await expect(page.getByRole('menu')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(menu(page)).toBeHidden()
  await expect(edit(page)).toBeFocused()

  await check(page).click({ button: 'right' })
  await expect(menu(page)).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await expect(row(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Undo', exact: true }), 'focus follows the row that left').toBeFocused()
})

test('never swipes with a mouse, and keeps the native menu for selected text and fields', async ({ page }) => {
  await page.goto(url)
  const box = (await edit(page).boundingBox())!
  await page.mouse.move(box.x + 20, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(box.x + 260, box.y + 20, { steps: 5 })
  await expect(content(page)).not.toHaveAttribute('style', /translate/)
  await page.mouse.up()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()

  const prevented = () => edit(page).evaluate(element =>
    !element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 50 })))
  await edit(page).evaluate(element => window.getSelection()?.selectAllChildren(element))
  expect(await prevented()).toBe(false)
  await page.evaluate(() => window.getSelection()?.removeAllRanges())
  expect(await prevented()).toBe(true)
  expect(await content(page).evaluate((element) => {
    const field = element.appendChild(document.createElement('input'))
    return !field.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))
  })).toBe(false)
})

test('shows the row\'s own menu whole inside the wrapper', async ({ page }) => {
  await page.goto(url)
  await row(page).getByRole('button', { name: 'More actions for Book the dentist' }).click()
  const box = (await page.getByRole('menu').boundingBox())!
  const wrapper = (await row(page).boundingBox())!
  expect(box.height, 'the menu is taller than its row, so it must reach past it').toBeGreaterThan(wrapper.height)
  for (const item of await page.getByRole('menuitem').all()) {
    const { x, y, width, height } = (await item.boundingBox())!
    expect(await item.evaluate((element, [px, py]) => element.contains(document.elementFromPoint(px!, py!)), [x + width / 2, y + height / 2])).toBe(true)
  }
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`axe finds no violations with Archive revealed and the menu open in ${colorScheme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(url)
    await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), colorScheme === 'dark')
    const scan = async (include: string) => (await new AxeBuilder({ page }).include(include).analyze()).violations
      .map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target.join(' ')).join(', ')}`)
    await drag(page, edit(page), { by: [-150, 0], from: 290 })
    await expect(archive(page)).toBeInViewport({ ratio: 1 })
    await page.waitForTimeout(250)
    expect(await scan('.task-list-example')).toEqual([])
    await page.keyboard.press('Escape')
    await edit(page).click({ button: 'right' })
    await expect(menu(page)).toBeVisible()
    expect(await scan('[role="menu"]')).toEqual([])
  })
}
