import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'

import { UiChipGroup, UiQuickEntry, UiStatTile, UiTaskRow } from '../src/index.js'

describe('UiTaskRow', () => {
  it('requests completion and editing from separate controls without changing its own state', async () => {
    const wrapper = mount(UiTaskRow, {
      props: { title: 'Buy milk' },
      slots: { meta: 'Today', note: '<button type="button">Retry</button>' },
    })
    const check = wrapper.get('[role="checkbox"]')
    const edit = wrapper.get('.fg-task-row__edit')
    expect(edit.element.contains(check.element)).toBe(false)
    expect(edit.find('button').exists()).toBe(false)

    await check.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
    expect(wrapper.emitted('edit')).toBeUndefined()
    expect(check.attributes('aria-checked')).toBe('false')

    await edit.trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
  })
})

describe('UiQuickEntry', () => {
  const mountEntry = (onSubmit: (text: string, draft: { value: string }) => void, props = {}) => {
    const draft = ref('')
    const wrapper = mount(defineComponent({
      components: { UiQuickEntry },
      setup: () => ({ draft, props, submit: (text: string) => onSubmit(text, draft) }),
      template: '<UiQuickEntry v-model="draft" label="New task" v-bind="props" @submit="submit" />',
    }), { attachTo: document.body })
    return { draft, wrapper, input: wrapper.get('input') }
  }

  it('trims and clears each submitted text, and ignores blank text', async () => {
    const added: string[] = []
    const { wrapper, input, draft } = mountEntry(text => added.push(text))
    await input.setValue('  Buy milk ')
    await wrapper.get('form').trigger('submit')
    expect(draft.value).toBe('')
    expect(input.element.value).toBe('')
    await input.setValue('   ')
    await wrapper.get('form').trigger('submit')
    expect(added).toEqual(['Buy milk'])
    expect(input.element.value).toBe('   ')
    wrapper.unmount()
  })

  it('lets a submit handler put refused text back', async () => {
    const { wrapper, input } = mountEntry((text, draft) => { draft.value = text })
    await input.setValue('Buy milk')
    await wrapper.get('form').trigger('submit')
    await nextTick()
    expect(input.element.value).toBe('Buy milk')
    wrapper.unmount()
  })

  it('holds the next submit while busy and keeps the draft editable', async () => {
    const added: string[] = []
    const { wrapper, input, draft } = mountEntry(text => added.push(text), { busy: true })
    await input.setValue('Buy milk')
    await wrapper.get('form').trigger('submit')
    expect(added).toEqual([])
    expect(draft.value).toBe('Buy milk')
    expect(input.attributes('disabled')).toBeUndefined()
    expect(wrapper.get('button').attributes('disabled')).toBeUndefined()
    wrapper.unmount()
  })
})

describe('UiChipGroup', () => {
  it('requests another value, ignores the selected chip, and stays controlled', async () => {
    const wrapper = mount(UiChipGroup, {
      props: {
        label: 'Due',
        modelValue: 'today',
        items: [
          { value: 'none', label: 'No date' },
          { value: 'today', label: 'Today', detail: '5:00 PM', datetime: '2026-12-25T17:00' },
        ],
      },
    })
    const [none, today] = wrapper.findAll('button')
    expect(today?.get('time').attributes('datetime')).toBe('2026-12-25T17:00')
    await today?.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await none?.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['none']])
    expect(wrapper.findAll('button').map(chip => chip.attributes('aria-pressed'))).toEqual(['false', 'true'])
  })
})

describe('UiStatTile', () => {
  it.each([
    [{ href: '/today' }, 'A', { 'aria-current': 'page', 'aria-pressed': undefined }],
    [{ as: 'button' as const }, 'BUTTON', { 'aria-current': undefined, 'aria-pressed': 'true' }],
    [{}, 'DIV', { 'aria-current': undefined, 'aria-pressed': undefined }],
  ])('marks the current tile for %j', (props, tag, state) => {
    const wrapper = mount(UiStatTile, { props: { label: 'Today', value: 0, current: true, ...props } })
    expect(wrapper.element.tagName).toBe(tag)
    for (const [name, value] of Object.entries(state)) expect(wrapper.attributes(name)).toBe(value)
    expect(wrapper.find('dl').exists()).toBe(tag === 'DIV')
    expect(wrapper.text()).toContain('0')
  })
})
