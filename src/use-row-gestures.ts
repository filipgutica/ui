import { onScopeDispose, readonly, ref, watch } from 'vue'

import type { Ref } from 'vue'

export interface RowGesturesOptions {
  root: Readonly<Ref<HTMLElement | null>>
  /** Which gestures are on. Read when a touch starts and as it moves. */
  allows: (gesture: 'right' | 'left' | 'press') => boolean
  /** The width of the action a left swipe reveals. */
  revealWidth: () => number
  /** A right swipe released past its threshold. */
  onSwipeRight: () => void
  /** A finger held still. */
  onLongPress: (event: PointerEvent) => void
}

/** Movement below this is a tap or a press; a finger never holds perfectly still. */
const SLOP = 10
const LONG_PRESS_MS = 500
/** iOS and Android start their own back and forward swipes this close to a screen edge. */
const SCREEN_EDGE = 24
/** A click this soon after a gesture ends came from lifting the finger. */
const RELEASE_CLICK_MS = 400

/** Content whose own long press, right click, and text selection must keep working. */
const NATIVE_FIELDS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'
export const keepsNativeMenu = (target: EventTarget | null, root: HTMLElement): boolean => {
  if (target instanceof Element && target.closest(`${NATIVE_FIELDS}, a[href], .fg-task-row__note`)) return true
  const selection = window.getSelection()
  return selection !== null && !selection.isCollapsed && selection.containsNode(root, true)
}

interface Touch {
  id: number
  x: number
  y: number
  /** The offset the row had when the touch began: 0, or minus the revealed width. */
  from: number
  phase: 'undecided' | 'swiping' | 'ignored' | 'pressed'
  nearEdge: boolean
}

/**
 * One owner for a row's touch gestures, so a swipe, a long press, and the click that follows either
 * cannot act on the same touch. A mouse never swipes: dragging selects text, and right click opens the menu.
 */
export const useRowGestures = ({ root, allows, revealWidth, onSwipeRight, onLongPress }: RowGesturesOptions) => {
  const offset = ref(0)
  const dragging = ref(false)
  const armed = ref(false)
  const revealed = ref(false)

  let touch: Touch | undefined
  let pressTimer: ReturnType<typeof setTimeout> | undefined
  let ignoreClicksUntil = 0

  const endTouch = (): void => {
    clearTimeout(pressTimer)
    touch = undefined
    dragging.value = false
    armed.value = false
  }
  const settle = (reveal: boolean): void => {
    revealed.value = reveal
    offset.value = reveal ? -revealWidth() : 0
  }
  const close = (): void => {
    endTouch()
    settle(false)
  }
  const ignoreReleaseClick = (): void => { ignoreClicksUntil = performance.now() + RELEASE_CLICK_MS }

  const onPointerdown = (event: PointerEvent): void => {
    ignoreClicksUntil = 0
    if (event.target instanceof Element && event.target.closest('.fg-row-actions__reveal')) return
    if (event.pointerType === 'mouse') {
      if (revealed.value && event.button === 0) {
        close()
        ignoreReleaseClick()
      }
      return
    }
    // A second finger is a pinch, so the first one's gesture ends with nothing done.
    if (!event.isPrimary) {
      const wasRevealed = revealed.value
      endTouch()
      settle(wasRevealed)
      return
    }
    if (event.target instanceof Element && event.target.closest(NATIVE_FIELDS)) return
    touch = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: offset.value,
      phase: 'undecided',
      nearEdge: event.clientX < SCREEN_EDGE || event.clientX > window.innerWidth - SCREEN_EDGE,
    }
    if (!revealed.value && allows('press') && root.value && !keepsNativeMenu(event.target, root.value)) {
      pressTimer = setTimeout(() => {
        if (touch) touch.phase = 'pressed'
        onLongPress(event)
      }, LONG_PRESS_MS)
    }
  }

  const onPointermove = (event: PointerEvent): void => {
    if (touch?.id !== event.pointerId) return
    const [dx, dy] = [event.clientX - touch.x, event.clientY - touch.y]
    if (touch.phase === 'undecided') {
      if (Math.hypot(dx, dy) < SLOP) return
      clearTimeout(pressTimer)
      const wanted = touch.from < 0 || allows(dx > 0 ? 'right' : 'left')
      touch.phase = !touch.nearEdge && wanted && Math.abs(dx) > Math.abs(dy) ? 'swiping' : 'ignored'
    }
    if (touch.phase !== 'swiping') return
    dragging.value = true
    // Start from the slop, so the row does not jump when the swipe is recognised.
    const moved = touch.from + dx - Math.sign(dx) * Math.min(SLOP, Math.abs(dx))
    const width = root.value?.offsetWidth ?? 0
    // A swipe that starts on a revealed row only closes it.
    const most = touch.from < 0 || !allows('right') ? 0 : width
    offset.value = Math.min(most, Math.max(allows('left') ? -revealWidth() : 0, moved))
    armed.value = offset.value > 0 && offset.value >= Math.min(144, Math.max(72, width * 0.35))
  }

  const onPointerup = (event: PointerEvent): void => {
    if (touch?.id !== event.pointerId) return
    const { phase, from } = touch
    const run = armed.value
    endTouch()
    if (phase === 'swiping') {
      settle(offset.value < 0 && -offset.value >= revealWidth() / 2)
      ignoreReleaseClick()
      if (run) onSwipeRight()
    } else if (phase === 'pressed') {
      ignoreReleaseClick()
    } else if (from < 0) {
      // A tap on a revealed row closes it and does nothing else.
      settle(false)
      if (phase === 'undecided') ignoreReleaseClick()
    }
  }

  // Without this, Chromium counts a quick swipe as a fling and drops the next tap, such as one on the
  // action the swipe just revealed. It arrives after the pointermove for the same movement.
  const onTouchmove = (event: TouchEvent): void => {
    if (touch?.phase === 'swiping' && event.cancelable) event.preventDefault()
  }

  // The browser took the touch, to scroll or zoom.
  const onPointercancel = (event: PointerEvent): void => {
    if (touch?.id !== event.pointerId) return
    const { from } = touch
    endTouch()
    settle(from < 0)
  }

  const onClickCapture = (event: MouseEvent): void => {
    // A keyboard click has no detail, and never follows a finger.
    if (event.detail === 0 || performance.now() > ignoreClicksUntil) return
    ignoreClicksUntil = 0
    event.preventDefault()
    event.stopPropagation()
  }

  /** The native long press opened the menu first, so this touch is over. */
  const claimPress = (): boolean => {
    clearTimeout(pressTimer)
    if (touch?.phase === 'swiping' || touch?.phase === 'pressed') return false
    if (touch) touch.phase = 'pressed'
    return true
  }

  let stopWatchingPage = (): void => {}
  watch(revealed, (open) => {
    stopWatchingPage()
    if (!open) return
    const onOutside = (event: Event): void => {
      if (!(event.target instanceof Node) || !root.value?.contains(event.target)) close()
    }
    const onEscape = (event: KeyboardEvent): void => { if (event.key === 'Escape') close() }
    document.addEventListener('pointerdown', onOutside, true)
    document.addEventListener('scroll', close, true)
    document.addEventListener('keydown', onEscape)
    stopWatchingPage = () => {
      document.removeEventListener('pointerdown', onOutside, true)
      document.removeEventListener('scroll', close, true)
      document.removeEventListener('keydown', onEscape)
      stopWatchingPage = () => {}
    }
  })
  onScopeDispose(() => {
    endTouch()
    stopWatchingPage()
  })

  return {
    offset: readonly(offset),
    dragging: readonly(dragging),
    armed: readonly(armed),
    revealed: readonly(revealed),
    close,
    claimPress,
    listeners: {
      pointerdown: onPointerdown,
      pointermove: onPointermove,
      pointerup: onPointerup,
      pointercancel: onPointercancel,
      touchmove: onTouchmove,
    },
    onClickCapture,
  }
}
