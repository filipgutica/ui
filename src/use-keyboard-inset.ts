import { onScopeDispose, watch } from 'vue'

import type { Ref } from 'vue'

/**
 * Keeps an element fixed to the bottom of the page above a phone's on-screen keyboard. The keyboard
 * shrinks only the visual viewport, so CSS alone cannot see it. While `target` is set, this writes
 * --fg-keyboard-inset (the height the keyboard covers) and --fg-visible-height to it.
 */
export const useKeyboardInset = (target: Readonly<Ref<HTMLElement | null | undefined>>): void => {
  let stop = (): void => {}

  watch(target, (element) => {
    stop()
    const viewport = window.visualViewport
    if (!element || !viewport) return
    const update = (): void => {
      // A pinch zoom shrinks the visual viewport too, and is not a keyboard.
      const zoomed = viewport.scale > 1.01
      const inset = zoomed ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      element.style.setProperty('--fg-keyboard-inset', `${inset}px`)
      element.style.setProperty('--fg-visible-height', `${zoomed ? window.innerHeight : viewport.height}px`)
    }
    update()
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    stop = () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      stop = () => {}
    }
  }, { flush: 'post' })

  onScopeDispose(() => stop())
}
