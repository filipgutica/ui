<template>
  <!-- A native form, so the browser decides what Enter means while an input method is composing. -->
  <form
    ref="form"
    class="fg-quick-entry"
    @mousedown="keepFieldFocus"
    @submit.prevent="onSubmit"
  >
    <div class="fg-quick-entry__row">
      <!-- lg text is 16px, so iOS does not zoom the page when the field takes focus. -->
      <UiInput
        class="fg-quick-entry__field"
        size="lg"
        :model-value="modelValue"
        :aria-label="label"
        :placeholder="placeholder"
        autocomplete="off"
        enterkeyhint="enter"
        @update:model-value="emit('update:modelValue', $event)"
      />
      <!-- Busy without disabled: disabling the focused button would drop focus and close the keyboard. -->
      <UiButton
        type="submit"
        icon-only
        size="lg"
        :aria-label="addLabel"
        :aria-busy="busy ? 'true' : undefined"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          aria-hidden="true"
        ><path d="M8 3v10M3 8h10" /></svg>
      </UiButton>
    </div>
    <slot />
  </form>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'

import UiButton from './UiButton.vue'
import UiInput from './UiInput.vue'

export interface UiQuickEntryProps {
  /** Names the field for assistive technology. */
  label: string
  /** The draft. Your app owns it, so it can store and restore it. */
  modelValue?: string
  placeholder?: string | undefined
  /** The add button's accessible name. */
  addLabel?: string
  /** Holds the next submit while one saves. The field stays usable and keeps focus. */
  busy?: boolean
}

const {
  label,
  modelValue = '',
  placeholder = undefined,
  addLabel = 'Add',
  busy = false,
} = defineProps<UiQuickEntryProps>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void
  (event: 'submit', text: string): void
}>()

defineSlots<{ default?(): unknown }>()

const form = useTemplateRef<HTMLFormElement>('form')
const field = (): HTMLInputElement | null | undefined =>
  form.value?.querySelector<HTMLInputElement>('.fg-quick-entry__field')

const focus = (): void => field()?.focus()

// A press on Add or a chip would move focus off the field, which closes a phone's keyboard. This is
// mousedown, not pointerdown: WebKit fires no click after a cancelled touch pointerdown.
const keepFieldFocus = (event: MouseEvent): void => {
  const pressed = event.target instanceof Element && event.target.closest('button')
  if (pressed && document.activeElement === field()) event.preventDefault()
}

const onSubmit = (): void => {
  focus()
  const text = modelValue.trim()
  if (busy || !text) return
  // Clear first, so a submit handler that refuses the text can put it back.
  emit('update:modelValue', '')
  emit('submit', text)
}

defineExpose({ focus })
</script>
