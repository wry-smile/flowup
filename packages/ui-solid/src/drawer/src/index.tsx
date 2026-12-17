import {
  drawerPanel,
  overlayHeader,
  drawerClose,
  overlayFooter,
} from '../../browser/overlay-styles'
import { createOverlay, isTopOverlay } from '../../shared/overlay'
import { Show } from 'solid-js'
import { Portal } from '@solidjs/web'

import type { DrawerProps } from './types'

export function Drawer(props: DrawerProps) {
  let anchor!: HTMLSpanElement
  const portalHost = createOverlay(
    () => props.open,
    () => anchor,
    () => props.onClose(),
    props,
    true,
  )
  return (
    <>
      <span ref={element => (anchor = element)} class="hidden" aria-hidden="true" />
      <Show when={portalHost()}>
        {host => (
          <Portal mount={host()}>
            <Show when={props.open}>
              <div
                class="fixed inset-0 z-[99999] bg-black/35"
                onPointerDown={e => {
                  if (e.target === e.currentTarget && isTopOverlay(host())) props.onClose()
                }}
              >
                <aside
                  role="dialog"
                  aria-modal="true"
                  aria-label={props.title}
                  class={`${drawerPanel} ${props.class ?? ''}`}
                >
                  <header class={overlayHeader}>
                    <strong class="text-[14px]">{props.title}</strong>
                    <button
                      type="button"
                      aria-label={props.closeLabel ?? 'Close drawer'}
                      onClick={props.onClose}
                      class={drawerClose}
                    >
                      ×
                    </button>
                  </header>
                  <div class="min-h-0 flex-1 overflow-auto p-5">{props.children}</div>
                  <Show when={props.footer}>
                    <footer class={overlayFooter}>{props.footer}</footer>
                  </Show>
                </aside>
              </div>
            </Show>
          </Portal>
        )}
      </Show>
    </>
  )
}
