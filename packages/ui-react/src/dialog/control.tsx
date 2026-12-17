import {
  dialogBackdrop,
  dialogPanel,
  overlayHeader,
  fullscreenButton,
  dialogClose,
  overlayFooter,
} from '../browser/overlay-styles'
import { useOverlay } from '../shared/overlay'
import { createPortal } from 'react-dom'
import { isTopOverlay } from '../browser/overlay'
import { useRef } from 'react'
import type { DialogProps } from './types'

export function Dialog(props: DialogProps) {
  const anchor = useRef<HTMLSpanElement>(null)
  const host = useOverlay(props.open, anchor, props.onClose, props.mountTo, true)
  return (
    <>
      <span ref={anchor} className="hidden" aria-hidden="true" />
      {host &&
        createPortal(
          <div
            className={`${dialogBackdrop} ${props.fullscreen ? '' : 'p-5'}`}
            onPointerDown={e => {
              if (e.target === e.currentTarget && isTopOverlay(host)) props.onClose()
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label={props.title}
              className={`${dialogPanel} ${props.fullscreen ? 'h-full max-w-none' : 'max-h-full max-w-[520px] rounded-(--fui-radius) border border-(--fui-text-subtle) shadow-[0_10px_35px_rgba(0,0,0,.28)]'} ${props.className ?? ''}`}
            >
              <header className={overlayHeader}>
                <strong className="text-[14px]">{props.title}</strong>
                <div className="ml-auto flex items-center gap-3">
                  {props.onFullscreenChange && (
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
                      className={fullscreenButton}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="size-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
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
                  )}
                  <button
                    type="button"
                    aria-label={props.closeLabel ?? 'Close dialog'}
                    onClick={props.onClose}
                    className={dialogClose}
                  >
                    ×
                  </button>
                </div>
              </header>
              <div className="min-h-0 flex-1 overflow-auto p-5">{props.children}</div>
              {props.footer && <footer className={overlayFooter}>{props.footer}</footer>}
            </section>
          </div>,
          host,
        )}
    </>
  )
}
