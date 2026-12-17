export interface DrawerProps {
  open: boolean
  title: string
  footer?: string
  onClose?: () => void
  closeLabel?: string
  mountTo?: HTMLElement | string
  className?: string
}
