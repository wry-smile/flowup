import type { ReactNode } from 'react'
export interface CollapseProps {
  title: string
  children: ReactNode
  open?: boolean
  defaultOpen?: boolean
  extra?: ReactNode
  onToggle?: (open: boolean) => void
  className?: string
}
