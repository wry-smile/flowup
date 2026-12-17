import type { JSX } from '@solidjs/web'
export interface DialogProps {
  open: boolean
  title: string
  children?: JSX.Element
  footer?: JSX.Element
  onClose: () => void
  closeLabel?: string
  mountTo?: HTMLElement | string
  fullscreen?: boolean
  onFullscreenChange?: (fullscreen: boolean) => void
  enterFullscreenLabel?: string
  exitFullscreenLabel?: string
  class?: string
}
