import { drawerPanel, overlayHeader, drawerClose, overlayFooter } from '../browser/overlay-styles'
import { useOverlay } from '../shared/overlay'
import { createPortal } from 'react-dom'
import { isTopOverlay } from '../browser/overlay'
import { useRef } from 'react'
import type { DrawerProps } from './types'

export function Drawer(props: DrawerProps) {
  const anchor = useRef<HTMLSpanElement>(null)
  const host = useOverlay(props.open, anchor, props.onClose, props.mountTo, true)
  return (
    <>
      <span ref={anchor} className="hidden" aria-hidden="true" />
      {host &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] bg-black/35"
            onPointerDown={e => {
              if (e.target === e.currentTarget && isTopOverlay(host)) props.onClose()
            }}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={props.title}
              className={`${drawerPanel} ${props.className ?? ''}`}
            >
              <header className={overlayHeader}>
                <strong className="text-[14px]">{props.title}</strong>
                <button
                  type="button"
                  aria-label={props.closeLabel ?? 'Close drawer'}
                  onClick={props.onClose}
                  className={drawerClose}
                >
                  ×
                </button>
              </header>
              <div className="min-h-0 flex-1 overflow-auto p-5">{props.children}</div>
              {props.footer && <footer className={overlayFooter}>{props.footer}</footer>}
            </aside>
          </div>,
          host,
        )}
    </>
  )
}
