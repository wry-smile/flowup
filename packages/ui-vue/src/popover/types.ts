import type { Placement } from '@floating-ui/dom'

export interface PopoverProps {
  id?: string
  trigger?: string
  open?: boolean
  defaultOpen?: boolean
  placement?: Placement
  mountTo?: HTMLElement | string
  onOpenChange?: (open: boolean) => void
}
