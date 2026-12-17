import { shallowRef, watch, watchPostEffect } from 'vue'
import { mountOverlay } from '../browser/overlay'
import { autoPositionPopup } from '../browser/floating'
import type { Placement } from '@floating-ui/dom'

export function useLayer(
  open: () => boolean,
  close: () => void,
  options: { mountTo?: HTMLElement | string; placement?: Placement; popupMinWidth?: number },
  modal = false,
) {
  const anchor = shallowRef<HTMLElement>()
  const host = shallowRef<HTMLElement>()
  const panel = shallowRef<HTMLElement>()
  watchPostEffect(cleanup => {
    if (!open() || !anchor.value) return
    const layer = mountOverlay(anchor.value, close, options.mountTo, modal)
    host.value = layer.host
    cleanup(() => {
      host.value = undefined
      layer.dispose()
    })
  })
  if (!modal)
    watch(
      [anchor, panel],
      ([source, target], _, cleanup) => {
        if (source && target)
          cleanup(
            autoPositionPopup(source, target, {
              placement: options.placement,
              minWidth: options.popupMinWidth,
            }),
          )
      },
      { flush: 'post' },
    )
  return { anchor, host, panel }
}
