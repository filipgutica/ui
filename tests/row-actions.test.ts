import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { UiRowActions } from '../src/index.js'

const ROW_WIDTH = 600
const ACTION_WIDTH = 90

const mountRow = () => {
  // happy-dom has no layout, so give the row and its Archive button their widths.
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('fg-row-actions__reveal') ? ACTION_WIDTH : ROW_WIDTH
  })
  const wrapper = mount(UiRowActions, {
    attachTo: document.body,
    props: {
      label: 'Actions for Buy milk',
      items: [{ id: 'edit', label: 'Edit' }],
      swipeRight: { id: 'toggle', label: 'Complete' },
      swipeLeft: { id: 'archive', label: 'Archive' },
    },
    slots: { default: '<p class="title">Buy milk</p><p class="fg-task-row__note">Saved offline</p>' },
  })
  /** Swipes sideways from the middle of the screen, `at` ms after the finger lands. */
  const swipe = async (dx: number, { on = '.title', at = 50 } = {}) => {
    const send = (type: string, clientX: number, time: number) => {
      const event = new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX, clientY: 20,
      })
      Object.defineProperty(event, 'timeStamp', { value: time })
      wrapper.get(on).element.dispatchEvent(event)
    }
    const x = window.innerWidth / 2
    send('pointerdown', x, 1000)
    send('pointermove', x + dx, 1000 + at)
    send('pointerup', x + dx, 1000 + at + 10)
    await wrapper.vm.$nextTick()
  }
  const shift = () => wrapper.get('.fg-row-actions__content').attributes('style')
  return { wrapper, swipe, shift }
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('UiRowActions', () => {
  it('runs the right swipe once a wide row has moved 120px, not a share of its width', async () => {
    const { wrapper, swipe } = mountRow()
    // The first 10px of travel only decides the direction.
    await swipe(129)
    expect(wrapper.emitted('select')).toBeUndefined()
    await swipe(130)
    expect(wrapper.emitted('select')).toEqual([['toggle']])
  })

  it('returns a revealed row to rest when it loses its left action', async () => {
    const { wrapper, swipe, shift } = mountRow()
    await swipe(-120)
    expect(shift()).toContain(`translateX(-${ACTION_WIDTH}px)`)
    await wrapper.setProps({ swipeLeft: undefined })
    expect(shift()).toBeUndefined()
  })

  it('swipes from a note, but not once a held finger is selecting its text', async () => {
    const { swipe, shift } = mountRow()
    await swipe(-120, { on: '.fg-task-row__note', at: 600 })
    expect(shift()).toBeUndefined()
    await swipe(-120, { on: '.fg-task-row__note' })
    expect(shift()).toContain('translateX')
  })

  it('stops listening for a second finger when a touch ends, is cancelled, or loses its row', async () => {
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    const count = (spy: typeof add | typeof remove) => spy.mock.calls.filter(([type]) => type === 'pointerdown').length
    for (const ending of ['pointerup', 'pointercancel', 'unmount']) {
      vi.useFakeTimers()
      const { wrapper } = mountRow()
      add.mockClear()
      remove.mockClear()
      const send = (type: string) => wrapper.get('.title').element.dispatchEvent(new PointerEvent(type, {
        bubbles: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: 300, clientY: 20,
      }))
      send('pointerdown')
      expect(count(add)).toBe(1)
      if (ending === 'unmount') wrapper.unmount()
      else send(ending)
      expect(count(remove), ending).toBeGreaterThanOrEqual(1)
      await vi.advanceTimersByTimeAsync(600)
      expect(document.querySelector('[role="menu"]'), ending).toBeNull()
      vi.useRealTimers()
    }
  })

  it.each([['swipe', 160], ['long press', 0]])('cancels a %s when the row is disabled mid-touch, with or without a left action', async (_, dx) => {
    for (const swipeLeft of [{ id: 'archive', label: 'Archive' }, undefined]) {
      vi.useFakeTimers()
      const { wrapper } = mountRow()
      await wrapper.setProps({ swipeLeft })
      const send = (type: string, clientX: number) => wrapper.get('.title').element.dispatchEvent(new PointerEvent(type, {
        bubbles: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX, clientY: 20,
      }))
      send('pointerdown', 300)
      if (dx) send('pointermove', 300 + dx)
      await wrapper.setProps({ disabled: true })
      await vi.advanceTimersByTimeAsync(600)
      send('pointerup', 300 + dx)
      expect(wrapper.emitted('select')).toBeUndefined()
      expect(document.querySelector('[role="menu"]')).toBeNull()
      wrapper.unmount()
      vi.useRealTimers()
    }
  })
})
