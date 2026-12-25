<script setup lang="ts">
import { DropdownMenuItem, DropdownMenuSeparator } from 'reka-ui'
import { computed } from 'vue'

import type { UiOverflowMenuItem } from './UiOverflowMenu.vue'

// The rows of UiOverflowMenu and of UiRowActions' menu, so both order and draw the same items alike.
const { items } = defineProps<{ items: readonly UiOverflowMenuItem[] }>()

const emit = defineEmits<{
  (event: 'choose', id: string): void
}>()

defineSlots<{
  icon?(props: { item: UiOverflowMenuItem }): unknown
}>()

// Destructive items go last, after one separator, whatever order the caller passes.
const rows = computed(() => {
  const actions = items.filter(item => item.tone !== 'danger')
  const destructive = items.filter(item => item.tone === 'danger')
  return [...actions, ...destructive].map((item, index) => ({
    item,
    separatorBefore: index > 0 && index === actions.length,
  }))
})
</script>

<template>
  <template
    v-for="{ item, separatorBefore } in rows"
    :key="item.id"
  >
    <DropdownMenuSeparator
      v-if="separatorBefore"
      class="fg-overflow-menu__separator"
    />
    <DropdownMenuItem
      as-child
      :disabled="item.disabled === true"
      :text-value="item.label"
      @select="emit('choose', item.id)"
    >
      <button
        type="button"
        class="fg-overflow-menu__item"
        :data-tone="item.tone"
        :disabled="item.disabled"
      >
        <slot
          name="icon"
          :item="item"
        />
        {{ item.label }}
      </button>
    </DropdownMenuItem>
  </template>
</template>
