import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import type { Page } from '@playwright/test'

const url = '/#/examples/task-list'
const field = (page: Page) => page.getByRole('textbox', { name: 'New task' })
const row = (page: Page, title: string) => page.locator('[data-task]').filter({ hasText: title })

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('adds task after task without the field losing focus', async ({ page }) => {
    await page.goto(url)
    await field(page).tap()
    await page.evaluate(() => {
      const state = window as unknown as { blurs: number }
      state.blurs = 0
      document.querySelector('.fg-quick-entry__field')?.addEventListener('blur', () => { state.blurs += 1 })
    })
    await page.keyboard.type('First')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Second')
    await page.getByRole('button', { name: /^Tomorrow/ }).tap()
    await page.getByRole('button', { name: 'Add task' }).tap()
    await page.keyboard.type('Third')

    await expect(field(page)).toBeFocused()
    await expect(field(page)).toHaveValue('Third')
    expect(await page.evaluate(() => (window as unknown as { blurs: number }).blurs)).toBe(0)
    await expect(row(page, 'First')).toBeVisible()
    await expect(row(page, 'Second').locator('.fg-task-row__meta')).toContainText('9:00 AM')
    await expect(page.getByRole('button', { name: 'No date' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('keeps the chosen preset when it is pressed again, until No date resets it', async ({ page }) => {
    await page.goto(url)
    const tomorrow = page.getByRole('button', { name: /^Tomorrow/ })
    const noDate = page.getByRole('button', { name: 'No date' })
    await tomorrow.tap()
    await tomorrow.tap()
    await expect(tomorrow).toHaveAttribute('aria-pressed', 'true')
    await expect(noDate).toHaveAttribute('aria-pressed', 'false')
    await noDate.tap()
    await expect(noDate).toHaveAttribute('aria-pressed', 'true')
    await expect(tomorrow).toHaveAttribute('aria-pressed', 'false')
  })

  test('keeps a failed add as a row beside the newer draft', async ({ page }) => {
    await page.goto(url)
    await page.getByRole('switch', { name: 'Fail the next add' }).tap()
    await field(page).fill('Lost signal')
    await field(page).press('Enter')
    await page.keyboard.type('Newer')
    await expect(row(page, 'Lost signal')).toContainText('Not saved')
    await expect(field(page)).toHaveValue('Newer')
    await page.getByRole('button', { name: 'Retry saving Lost signal' }).tap()
    await expect(row(page, 'Lost signal')).not.toContainText('Not saved')
  })

  test('gives the check and the edit button separate 44px targets and full names', async ({ page }) => {
    await page.goto(url)
    const check = page.getByRole('checkbox', { name: 'Book the dentist', exact: true })
    const edit = page.getByRole('button', { name: /^Edit Book the dentist .*5:00 PM$/ })
    const [checkBox, editBox] = [(await check.boundingBox())!, (await edit.boundingBox())!]
    expect([checkBox.width, checkBox.height]).toEqual([44, 44])
    expect(editBox.height).toBeGreaterThanOrEqual(44)
    expect(checkBox.x + checkBox.width).toBeLessThanOrEqual(editBox.x)
    await check.tap()
    await expect(check).toBeChecked()
    await expect(page.getByRole('dialog')).toBeHidden()

    for (const chip of await page.getByRole('group', { name: 'Due' }).getByRole('button').all()) {
      expect((await chip.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    // 16px or more, or iOS zooms the page when a field takes focus.
    for (const input of await page.locator('.task-list-example input').all()) {
      expect(await input.evaluate(element => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    // The hidden "Edit" text stays in its row, so a list that scrolls on its own adds nothing to the page.
    expect(await page.locator('.fg-task-row__verb').first().evaluate(verb =>
      (verb as HTMLElement).offsetParent?.className)).toBe('fg-task-row__edit')
  })

  test('keeps an unsaved edit across a close, and offers both versions after a change elsewhere', async ({ page }) => {
    await page.goto(url)
    await row(page, 'Book the dentist').locator('.fg-task-row__edit').tap()
    const sheet = page.getByRole('dialog', { name: 'Edit task' })
    await sheet.getByLabel('Title').fill('Call the dentist')
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    const edit = row(page, 'Book the dentist').locator('.fg-task-row__edit')
    await expect(edit).toBeFocused()
    await expect(edit).toContainText('Unsaved edit')

    await page.getByRole('button', { name: /elsewhere$/ }).tap()
    await edit.tap()
    await expect(sheet.getByLabel('Title')).toHaveValue('Call the dentist')
    await expect(sheet.getByRole('status')).toContainText('Book the dentist for both kids')
    // Return must not save over the other version before the reader chooses one.
    await sheet.getByLabel('Title').press('Enter')
    await expect(sheet.getByRole('button', { name: 'Keep mine' })).toBeVisible()
    await sheet.getByRole('button', { name: 'Keep mine' }).tap()
    await sheet.getByRole('button', { name: 'Save' }).tap()
    await expect(row(page, 'Call the dentist')).toBeVisible()
  })

  test('undoes an archive from the edit sheet, moving focus to Undo and then to the restored row', async ({ page }) => {
    await page.goto(url)
    await row(page, 'Return library books').locator('.fg-task-row__edit').tap()
    await page.getByRole('dialog').getByRole('button', { name: 'Archive' }).tap()
    await expect(row(page, 'Return library books')).toHaveCount(0)
    const undo = page.getByRole('button', { name: 'Undo', exact: true })
    await expect(undo).toBeFocused()
    await expect(page.locator('.task-list-example > [role="status"]')).toHaveText('Archived Return library books')
    await undo.tap()
    await expect(row(page, 'Return library books').locator('.fg-task-row__edit')).toBeFocused()
  })

  test('keeps the edit sheet above the on-screen keyboard, and other dialogs at the bottom edge', async ({ page }) => {
    // Browsers under test have no on-screen keyboard, so this shrinks the visual viewport as one does.
    await page.addInitScript(() => {
      const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, offsetTop: 0, scale: 1 })
      Object.defineProperty(window, 'visualViewport', { value: viewport })
    })
    const setViewport = (values: { height: number, scale: number }) => page.evaluate((values) => {
      Object.assign(window.visualViewport!, values)
      window.visualViewport!.dispatchEvent(new Event('resize'))
    }, values)
    await page.goto(url)
    await row(page, 'Book the dentist').locator('.fg-task-row__edit').tap()
    const sheet = page.getByRole('dialog')
    const save = sheet.getByRole('button', { name: 'Save' })
    const bottom = async () => {
      const box = (await sheet.boundingBox())!
      return Math.round(box.y + box.height)
    }
    expect(await bottom()).toBe(844)
    const date = sheet.getByLabel('Date')
    await date.focus()
    await setViewport({ height: 300, scale: 1 })
    await expect.poll(bottom).toBe(300)
    const [dateBox, bodyBox] = [(await date.boundingBox())!, (await sheet.locator('.fg-dialog__body').boundingBox())!]
    // Scrolling lands on whole pixels, so allow one.
    expect(dateBox.y + dateBox.height, 'the focused field stays in view').toBeLessThanOrEqual(bodyBox.y + bodyBox.height + 1)
    expect((await sheet.boundingBox())!.y).toBeGreaterThanOrEqual(0)
    const saveBox = (await save.boundingBox())!
    expect(saveBox.y + saveBox.height).toBeLessThanOrEqual(300)
    // A pinch zoom shrinks the visual viewport too. It must not move the sheet, or pull the view to the field.
    await date.evaluate((element) => { element.scrollIntoView = () => { element.dataset.scrolled = 'true' } })
    await setViewport({ height: 400, scale: 2 })
    await expect.poll(bottom).toBe(844)
    await expect(date).not.toHaveAttribute('data-scrolled')

    await page.goto('/#/components/dialog')
    await page.getByRole('button', { name: 'Open dialog' }).tap()
    await expect(page.getByRole('dialog')).toBeVisible()
    await setViewport({ height: 300, scale: 1 })
    expect(await bottom()).toBe(844)
  })
})

test('reaches every control by keyboard, in reading order', async ({ page }) => {
  await page.goto(url)
  await field(page).focus()
  await page.keyboard.type('Typed')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Add task' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(field(page), 'adding from the button returns to the field').toBeFocused()
  const check = page.getByRole('checkbox', { name: 'Typed', exact: true })
  await check.focus()
  await expect(check.locator('.fg-task-row__mark')).toHaveCSS('outline-style', 'solid')
  await expect(check.locator('svg')).toBeHidden()
  await page.keyboard.press('Space')
  await expect(check).toBeChecked()
  await expect(check.locator('svg')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Edit Typed', exact: true })).toBeFocused()
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`axe finds no violations in ${colorScheme}`, async ({ page }) => {
    await page.goto(url)
    await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), colorScheme === 'dark')
    await page.getByRole('switch', { name: 'Fail the next add' }).click()
    await field(page).fill('Lost signal')
    await page.getByRole('button', { name: /^Tomorrow/ }).click()
    const scan = async (include: string) => (await new AxeBuilder({ page }).include(include).analyze()).violations
      .map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target.join(' ')).join(', ')}`)
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await scan('.task-list-example')).toEqual([])
    }
    await field(page).press('Enter')
    await row(page, 'Lost signal').locator('.fg-task-row__edit').click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.waitForTimeout(250)
    expect(await scan('[role="dialog"]')).toEqual([])
    await page.keyboard.press('Escape')
    expect(await scan('.task-list-example')).toEqual([])
  })
}
