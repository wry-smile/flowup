export interface CollapseProps {
  title: string
  open?: boolean
  defaultOpen?: boolean
  extra?: string
  onToggle?: (open: boolean) => void
  className?: string
}
