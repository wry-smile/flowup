import { createEffect, createSignal } from 'solid-js'
import { mountOverlay } from '../browser/overlay'
export { isTopOverlay } from '../browser/overlay'
export function createOverlay(
  open: () => boolean,
  anchor: () => HTMLElement,
  close: () => void,
  props: { mountTo?: HTMLElement | string },
  modal = false,
) {
  const [host, setHost] = createSignal<HTMLElement>()
  createEffect(open, visible => {
    if (!visible) {
      setHost(undefined)
      return
    }
    const layer = mountOverlay(anchor(), close, props.mountTo, modal)
    setHost(layer.host)
    return layer.dispose
  })
  return host
}
