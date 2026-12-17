import { focusOption } from '../browser/navigation'
import { createEffect, createSignal } from 'solid-js'
import { createOverlay } from './overlay'
import { autoPositionPopup } from '../browser/floating'

export function createPopup(
  open: () => boolean,
  anchor: () => HTMLElement,
  close: () => void,
  props: { mountTo?: HTMLElement | string; popupMinWidth?: number },
) {
  const host = createOverlay(open, anchor, close, props)
  const [element, setElement] = createSignal<HTMLElement>()
  createEffect(
    () => (open() ? element() : undefined),
    popup => {
      if (!popup || !popup.isConnected) return
      return autoPositionPopup(anchor(), popup, {
        matchWidth: props.popupMinWidth === undefined,
        minWidth: props.popupMinWidth,
      })
    },
  )

  function navigate(event: KeyboardEvent) {
    if (
      event.isComposing ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return
    const down = event.key === 'ArrowDown'
    if (!down && event.key !== 'ArrowUp') return
    event.preventDefault()
    event.stopPropagation()
    if (!open()) (event.currentTarget as HTMLElement).click()
    queueMicrotask(() => {
      if (!open()) return
      const popup = element()
      if (!popup) return
      focusOption(popup, down)
    })
  }
  return { host, setElement, navigate }
}
