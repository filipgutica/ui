<template>
  <div
    class="fg-task-row"
    :data-done="modelValue ? 'true' : undefined"
    :data-disabled="disabled ? 'true' : undefined"
  >
    <CheckboxRoot
      class="fg-task-row__check"
      :aria-labelledby="titleId"
      :disabled="disabled"
      :model-value="modelValue"
      @update:model-value="onUpdate"
    >
      <span
        class="fg-task-row__mark"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><path d="m4 8.5 2.75 2.75L12 5.5" /></svg>
      </span>
    </CheckboxRoot>
    <button
      type="button"
      class="fg-task-row__edit"
      :disabled="disabled"
      @click="emit('edit')"
    >
      <span class="fg-task-row__verb">{{ editLabel }}</span>
      <span
        :id="titleId"
        class="fg-task-row__title"
      >{{ title }}</span>
      <span
        v-if="slots.meta"
        class="fg-task-row__meta"
      ><slot name="meta" /></span>
    </button>
    <div
      v-if="slots.actions"
      class="fg-task-row__actions"
    >
      <slot name="actions" />
    </div>
    <div
      v-if="slots.note"
      class="fg-task-row__note"
    >
      <slot name="note" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { CheckboxRoot } from 'reka-ui'
import { useId } from 'vue'

export interface UiTaskRowProps {
  /** Names the check and, after `editLabel`, the edit button. */
  title: string
  /** Whether the task is done. */
  modelValue?: boolean
  disabled?: boolean
  /** The word a screen reader hears before the title on the edit button. */
  editLabel?: string
}

const {
  title,
  modelValue = false,
  disabled = false,
  editLabel = 'Edit',
} = defineProps<UiTaskRowProps>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'edit'): void
}>()

const slots = defineSlots<{
  /** Text and badges only: it renders inside the edit button. */
  meta?(): unknown
  /** Controls after the edit button, such as UiOverflowMenu. */
  actions?(): unknown
  /** A line under the row, such as why a save failed and a Retry button. */
  note?(): unknown
}>()

const titleId = useId()

const onUpdate = (value: boolean | 'indeterminate'): void => {
  emit('update:modelValue', value === true)
}
</script>
