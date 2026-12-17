import type { ReactNode } from 'react'
export type AlertStatus = 'info' | 'warning' | 'error'
export interface AlertProps {
  status?: AlertStatus
  children: ReactNode
  className?: string
}
