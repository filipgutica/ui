<script setup lang="ts">
import { DropdownMenuContent, DropdownMenuPortal, DropdownMenuRoot } from 'reka-ui'
import { onScopeDispose, ref, shallowRef, useTemplateRef, watch } from 'vue'

import { inOpenMenu, keepsNativeMenu, useRowGestures } from '../use-row-gestures.js'
import MenuRows from './MenuRows.vue'

import type { UiOverflowMenuItem } from './UiOverflowMenu.vue'

export interface UiRowSwipe {
  /** Emitted by `select`. */
  id: string
  label: string
}

export interface UiRowActionsProps {
  /** Names the menu, such as "Actions for Buy milk". */
  label: string
  /** The menu that a long press, a right click, or the keyboard's menu key opens. */
  items?: readonly UiOverflowMenuItem[]
  /** Runs when a right swipe is released past its threshold. Use an action the reader can undo. */
  swipeRight?: UiRowSwipe | undefined
  /** A left swipe reveals this button, and only a tap on it runs the action. */
  swipeLeft?: UiRowSwipe | undefined
  disabled?: boolean
}

const {
  label,
  items = [],
  swipeRight = undefined,
  swipeLeft = undefined,
  disabled = false,
} = defineProps<UiRowActionsProps>()

const emit = defineEmits<{
  (event: 'select', id: string): void
}>()

defineSlots<{
  /** The row. Give it a visible UiOverflowMenu with the same items. */
  default(): unknown
  icon?(props: { id: string }): unknown
}>()

const root = useTemplateRef<HTMLElement>('root')
const reveal = useTemplateRef<HTMLElement>('reveal')

// The menu opens at a point, so it has no trigger element for Reka to return focus to.
const menuOpen = ref(false)
const point = shallowRef({ x: 0, y: 0 })
const reference = { getBoundingClientRect: () => new DOMRect(point.value.x, point.value.y, 0, 0) }
let opener: HTMLElement | null = null
let selectedId: string | undefined

const FOCUSABLE = 'button:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
const openMenu = (x: number, y: number, target: EventTarget | null): void => {
  if (menuOpen.value) return
  // Only a revealed row. Closing also ends the touch, and a long press still needs it, to ignore the
  // click when the finger lifts.
  if (revealed.value) close()
  const pressed = target instanceof Element ? target.closest<HTMLElement>(FOCUSABLE) : null
  opener = pressed && root.value?.contains(pressed) ? pressed : root.value?.querySelector<HTMLElement>(FOCUSABLE) ?? null
  point.value = { x, y }
  menuOpen.value = true
}
// As in UiOverflowMenu: emit once the menu has closed and focus is back in the row, so a dialog the
// caller opens returns focus there.
const onMenuClosed = (event: Event): void => {
  event.preventDefault()
  opener?.focus()
  const id = selectedId
  selectedId = undefined
  if (id !== undefined) emit('select', id)
}

const { offset, dragging, armed, revealed, close, claimPress, listeners, onClickCapture } = useRowGestures({
  root,
  allows: (gesture) => {
    if (disabled) return false
    if (gesture === 'press') return items.length > 0
    return gesture === 'right' ? swipeRight !== undefined : swipeLeft !== undefined
  },
  revealWidth: () => reveal.value?.offsetWidth ?? 0,
  onSwipeRight: () => { if (swipeRight) emit('select', swipeRight.id) },
  onLongPress: ({ clientX, clientY, target }) => openMenu(clientX, clientY, target),
})

const hasMenuFor = (target: EventTarget | null): boolean =>
  !disabled && items.length > 0 && root.value !== null && !inOpenMenu(target) && !keepsNativeMenu(target, root.value)
const onContextmenu = (event: MouseEvent): void => {
  if (!hasMenuFor(event.target)) return
  event.preventDefault()
  if (claimPress()) openMenu(event.clientX, event.clientY, event.target)
}
// Safari sends no contextmenu event for these keys.
const onKeydown = (event: KeyboardEvent): void => {
  const menuKey = event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')
  if (!menuKey || !(event.target instanceof HTMLElement) || !hasMenuFor(event.target)) return
  event.preventDefault()
  const { left, bottom } = event.target.getBoundingClientRect()
  openMenu(left, bottom, event.target)
}
const onReveal = (): void => {
  close()
  if (swipeLeft) emit('select', swipeLeft.id)
}

// The row clips only while it is off its resting place. At rest a clip or a transform would cut off
// or move a menu that opens inside the row.
const displaced = ref(false)
let settleTimer: ReturnType<typeof setTimeout> | undefined
watch([offset, dragging], ([x, moving]) => {
  clearTimeout(settleTimer)
  if (x !== 0 || moving) displaced.value = true
  else settleTimer = setTimeout(() => { displaced.value = false }, 250)
})
onScopeDispose(() => clearTimeout(settleTimer))
watch(() => disabled, (off) => { if (off) close() })
// A row that loses its action while it is revealed would stay shifted beside nothing.
watch(() => !swipeLeft, (gone) => { if (gone) close() })
</script>

<template>
  <div
    ref="root"
    class="fg-row-actions"
    :data-swipe="!disabled && (swipeRight || swipeLeft) ? 'true' : undefined"
    :data-menu="!disabled && items.length ? 'true' : undefined"
    :data-displaced="displaced ? 'true' : undefined"
    :data-dragging="dragging ? 'true' : undefined"
    @contextmenu="onContextmenu"
    @keydown="onKeydown"
    @click.capture="onClickCapture"
    v-on="listeners"
  >
    <div
      v-if="swipeRight"
      class="fg-row-actions__commit"
      aria-hidden="true"
      :data-armed="armed ? 'true' : undefined"
      :style="{ width: `${Math.max(0, offset)}px` }"
    >
      <span class="fg-row-actions__action">
        <slot
          :id="swipeRight.id"
          name="icon"
        />
        {{ swipeRight.label }}
      </span>
    </div>
    <div
      class="fg-row-actions__content"
      :style="offset ? { transform: `translateX(${offset}px)` } : undefined"
    >
      <slot />
    </div>
    <div
      v-if="swipeLeft"
      class="fg-row-actions__end"
      :inert="!revealed"
      :style="{ width: `${Math.max(0, -offset)}px` }"
    >
      <button
        ref="reveal"
        type="button"
        class="fg-row-actions__reveal fg-row-actions__action"
        @click="onReveal"
      >
        <slot
          :id="swipeLeft.id"
          name="icon"
        />
        {{ swipeLeft.label }}
      </button>
    </div>
    <DropdownMenuRoot v-model:open="menuOpen">
      <DropdownMenuPortal>
        <!-- 2px off the point, so letting go of the mouse button does not land on the first item. -->
        <DropdownMenuContent
          class="fg-overflow-menu__content fg-row-actions__menu"
          :reference="reference"
          side="right"
          align="start"
          :side-offset="2"
          :collision-padding="8"
          loop
          :aria-label="label"
          @close-auto-focus="onMenuClosed"
          @contextmenu.prevent
        >
          <MenuRows
            :items="items"
            @choose="id => { selectedId = id }"
          >
            <template
              v-if="$slots.icon"
              #icon="{ item }"
            >
              <slot
                :id="item.id"
                name="icon"
              />
            </template>
          </MenuRows>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>
