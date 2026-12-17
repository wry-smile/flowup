import type { ReactNode } from 'react'
import type { Placement } from '@floating-ui/dom'

export interface PopoverProps {
  id?: string
  trigger: ReactNode
  children: ReactNode
  open?: boolean
  defaultOpen?: boolean
  placement?: Placement
  mountTo?: HTMLElement | string
  onOpenChange?: (open: boolean) => void
}
