export interface TabItem {
  id: string
  label: string
  content: import('react').ReactNode
}
export interface TabsProps {
  items: TabItem[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  className?: string
}
