import {
  dialogBackdrop,
  dialogPanel,
  overlayHeader,
  fullscreenButton,
  dialogClose,
  overlayFooter,
} from '../../browser/overlay-styles'
import { createOverlay, isTopOverlay } from '../../shared/overlay'
import { Show } from 'solid-js'
import { Portal } from '@solidjs/web'

import type { DialogProps } from './types'

export function Dialog(props: DialogProps) {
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
                class={`${dialogBackdrop} ${props.fullscreen ? '' : 'p-5'}`}
                onPointerDown={e => {
                  if (e.target === e.currentTarget && isTopOverlay(host())) props.onClose()
                }}
              >
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-label={props.title}
                  class={`${dialogPanel} ${props.fullscreen ? 'h-full max-w-none' : 'max-h-full max-w-[520px] rounded-(--fui-radius) border border-(--fui-text-subtle) shadow-[0_10px_35px_rgba(0,0,0,.28)]'} ${props.class ?? ''}`}
                >
                  <header class={overlayHeader}>
                    <strong class="text-[14px]">{props.title}</strong>
                    <div class="ml-auto flex items-center gap-3">
                      <Show when={props.onFullscreenChange}>
                        <button
                          type="button"
                          aria-label={
                            props.fullscreen
                              ? (props.exitFullscreenLabel ?? 'Exit fullscreen')
                              : (props.enterFullscreenLabel ?? 'Enter fullscreen')
                          }
                          title={
                            props.fullscreen
                              ? (props.exitFullscreenLabel ?? 'Exit fullscreen')
                              : (props.enterFullscreenLabel ?? 'Enter fullscreen')
                          }
                          onClick={() => props.onFullscreenChange?.(!props.fullscreen)}
                          class={fullscreenButton}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            class="size-4"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            aria-hidden="true"
                          >
                            <path
                              d={
                                props.fullscreen
                                  ? 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5'
                                  : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5'
                              }
                            />
                          </svg>
                        </button>
                      </Show>
                      <button
                        type="button"
                        aria-label={props.closeLabel ?? 'Close dialog'}
                        onClick={props.onClose}
                        class={dialogClose}
                      >
                        ×
                      </button>
                    </div>
                  </header>
                  <div class="min-h-0 flex-1 overflow-auto p-5">{props.children}</div>
                  <Show when={props.footer}>
                    <footer class={overlayFooter}>{props.footer}</footer>
                  </Show>
                </section>
              </div>
            </Show>
          </Portal>
        )}
      </Show>
    </>
  )
}
