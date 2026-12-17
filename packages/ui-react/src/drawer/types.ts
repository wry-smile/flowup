import type { ReactNode } from 'react'
export interface DrawerProps {
  open: boolean
  title: string
  children?: ReactNode
  footer?: ReactNode
  onClose: () => void
  closeLabel?: string
  mountTo?: HTMLElement | string
  className?: string
}
