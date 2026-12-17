import type { JSX } from '@solidjs/web'

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right'

export interface TooltipProps {
  content: JSX.Element
  placement?: TooltipPlacement
  children: JSX.Element
}
