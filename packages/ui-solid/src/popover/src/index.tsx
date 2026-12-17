import { popoverPanel } from '../../browser/overlay-styles'
import { createOverlay } from '../../shared/overlay'
import { Show, createEffect, createSignal } from 'solid-js'
import { Portal } from '@solidjs/web'
import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'

import type { PopoverProps } from './types'

export function Popover(props: PopoverProps) {
  const [localOpen, setLocalOpen] = createSignal(props.defaultOpen ?? false)
  const [panelElement, setPanelElement] = createSignal<HTMLDivElement>()
  let triggerElement!: HTMLButtonElement
  const open = () => ('open' in props ? !!props.open : localOpen())

  function setOpen(next: boolean) {
    if (!('open' in props)) setLocalOpen(next)
    props.onOpenChange?.(next)
  }

  const portalHost = createOverlay(
    open,
    () => triggerElement,
    () => setOpen(false),
    props,
  )
  createEffect(
    () => (open() ? panelElement() : undefined),
    floating => {
      if (!floating) return
      const update = () => {
        void computePosition(triggerElement, floating, {
          placement: props.placement ?? 'bottom-start',
          strategy: 'fixed',
          middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
        }).then(({ x, y }) => {
          if (floating.isConnected) {
            Object.assign(floating.style, { left: `${x}px`, top: `${y}px`, visibility: 'visible' })
          }
        })
      }
      floating.style.visibility = 'hidden'
      return autoUpdate(triggerElement, floating, update)
    },
  )

  return (
    <>
      <button
        ref={element => (triggerElement = element)}
        id={props.id}
        type="button"
        aria-expanded={open() ? 'true' : 'false'}
        aria-haspopup="dialog"
        aria-controls={props.id ? `${props.id}-popover` : undefined}
        onClick={() => setOpen(!open())}
        class="inline-flex items-center"
      >
        {props.trigger}
      </button>
      <Show when={open() && portalHost()}>
        <Portal mount={portalHost()!}>
          <div
            ref={element => {
              setPanelElement(element)
            }}
            id={props.id ? `${props.id}-popover` : undefined}
            role="dialog"
            class={popoverPanel}
          >
            {props.children}
          </div>
        </Portal>
      </Show>
    </>
  )
}
