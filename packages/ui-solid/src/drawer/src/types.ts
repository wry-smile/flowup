import type { JSX } from '@solidjs/web'
export interface DrawerProps {
  open: boolean
  title: string
  children?: JSX.Element
  footer?: JSX.Element
  onClose: () => void
  closeLabel?: string
  mountTo?: HTMLElement | string
  class?: string
}
