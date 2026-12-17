import type { JSX } from '@solidjs/web'
import type { Placement } from '@floating-ui/dom'

export interface PopoverProps {
  id?: string
  trigger: JSX.Element
  children: JSX.Element
  open?: boolean
  defaultOpen?: boolean
  placement?: Placement
  mountTo?: HTMLElement | string
  onOpenChange?: (open: boolean) => void
}
