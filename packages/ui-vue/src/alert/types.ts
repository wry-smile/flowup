export type AlertStatus = 'info' | 'warning' | 'error'
export interface AlertProps {
  status?: AlertStatus
  className?: string
}
