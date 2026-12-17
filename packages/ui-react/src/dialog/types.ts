import type { ReactNode } from 'react'
export interface DialogProps {
  open: boolean
  title: string
  children?: ReactNode
  footer?: ReactNode
  onClose: () => void
  closeLabel?: string
  mountTo?: HTMLElement | string
  fullscreen?: boolean
  onFullscreenChange?: (fullscreen: boolean) => void
  enterFullscreenLabel?: string
  exitFullscreenLabel?: string
  className?: string
}
