<template>
  <div
    class="fg-chip-group"
    role="group"
    :aria-label="label"
  >
    <button
      v-for="item in items"
      :key="item.value"
      type="button"
      class="fg-chip"
      :aria-pressed="modelValue === item.value"
      :disabled="disabled || item.disabled"
      @click="choose(item.value)"
    >
      <span class="fg-chip__label">
        {{ item.label }}
        <!-- Always drawn, so choosing a chip moves no other chip; the chosen one shows it. -->
        <svg
          class="fg-chip__tick"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        ><path d="m4 8.5 2.75 2.75L12 5.5" /></svg>
      </span>
      <time
        v-if="item.detail"
        class="fg-chip__detail"
        :datetime="item.datetime"
      >{{ item.detail }}</time>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
export interface UiChipItem<T extends string = string> {
  value: T
  label: string
  /** The exact date or time the chip sets, shown on a second line. */
  detail?: string
  /** The machine-readable form of `detail`, such as 2026-12-25T17:00. */
  datetime?: string
  disabled?: boolean
}

export interface UiChipGroupProps<T extends string = string> {
  /** Names the group for assistive technology. */
  label: string
  items: readonly UiChipItem<T>[]
  /** The selected chip. Undefined, or a value no chip has, leaves every chip unselected. */
  modelValue?: T | undefined
  disabled?: boolean
}

const {
  label,
  items,
  modelValue = undefined,
  disabled = false,
} = defineProps<UiChipGroupProps<T>>()

const emit = defineEmits<{
  (event: 'update:modelValue', value: T): void
}>()

// Pressing the selected chip does nothing. To clear the choice, offer a visible reset item.
const choose = (value: T): void => {
  if (value !== modelValue) emit('update:modelValue', value)
}
</script>
