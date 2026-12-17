import type { JSX } from '@solidjs/web'
export type AlertStatus = 'info' | 'warning' | 'error'
export interface AlertProps {
  status?: AlertStatus
  children: JSX.Element
  class?: string
}
