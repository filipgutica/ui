<template>
  <component
    :is="root"
    class="fg-stat-tile"
    :href="href"
    :type="root === 'button' ? 'button' : undefined"
    :aria-current="root === 'a' && current ? 'page' : undefined"
    :aria-pressed="root === 'button' ? current : undefined"
  >
    <!-- A static tile is a description list. A link or button may hold only phrasing content. -->
    <component
      :is="root === 'div' ? 'dl' : 'span'"
      class="fg-stat-tile__list"
    >
      <component
        :is="root === 'div' ? 'dt' : 'span'"
        class="fg-stat-tile__label"
      >
        <span
          v-if="slots.icon"
          class="fg-stat-tile__icon"
          aria-hidden="true"
        ><slot name="icon" /></span>
        {{ label }}
      </component>
      <component
        :is="root === 'div' ? 'dd' : 'span'"
        class="fg-stat-tile__value"
      >
        {{ value }}
      </component>
      <component
        :is="root === 'div' ? 'dd' : 'span'"
        v-if="context"
        class="fg-stat-tile__context"
      >
        {{ context }}
      </component>
    </component>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface UiStatTileProps {
  label: string
  value: string | number
  /** One line that says what the number means, such as "2 overdue". */
  context?: string | undefined
  /** Makes the tile a link to the records it counts. */
  href?: string | undefined
  /** Makes a tile without `href` a button, for a screen that filters in place. Listen for `click`. */
  as?: 'button' | undefined
  /** Marks the link or button whose records the screen shows. */
  current?: boolean
}

const {
  label,
  value,
  context = undefined,
  href = undefined,
  as = undefined,
  current = false,
} = defineProps<UiStatTileProps>()

const slots = defineSlots<{ icon?(): unknown }>()

const root = computed(() => href === undefined ? as ?? 'div' : 'a')
</script>
