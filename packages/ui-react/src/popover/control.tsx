import { popoverPanel } from '../browser/overlay-styles'
import { useOverlay } from '../shared/overlay'
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'

import type { PopoverProps } from './types'

export function Popover(props: PopoverProps) {
  const [localOpen, setLocalOpen] = useState(props.defaultOpen ?? false)
  const panelElement = useRef<HTMLDivElement>(null)
  const anchor = useRef<HTMLButtonElement>(null)
  const open = () => ('open' in props ? !!props.open : localOpen)

  function setOpen(next: boolean) {
    if (!('open' in props)) setLocalOpen(next)
    props.onOpenChange?.(next)
  }

  const host = useOverlay(open(), anchor, () => setOpen(false), props.mountTo)
  useLayoutEffect(() => {
    const floating = panelElement.current
    const triggerElement = anchor.current
    if (!host || !floating || !triggerElement) return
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
  }, [host, props.placement])

  return (
    <>
      <button
        ref={anchor}
        id={props.id}
        type="button"
        aria-expanded={open() ? 'true' : 'false'}
        aria-haspopup="dialog"
        aria-controls={props.id ? `${props.id}-popover` : undefined}
        onClick={() => setOpen(!open())}
        className="inline-flex items-center"
      >
        {props.trigger}
      </button>
      {host &&
        createPortal(
          <div
            ref={panelElement}
            id={props.id ? `${props.id}-popover` : undefined}
            role="dialog"
            className={popoverPanel}
          >
            {props.children}
          </div>,
          host,
        )}
    </>
  )
}
