export interface DialogProps {
  open: boolean
  title: string
  footer?: string
  onClose?: () => void
  closeLabel?: string
  mountTo?: HTMLElement | string
  fullscreen?: boolean
  onFullscreenChange?: (fullscreen: boolean) => void
  enterFullscreenLabel?: string
  exitFullscreenLabel?: string
  className?: string
}
