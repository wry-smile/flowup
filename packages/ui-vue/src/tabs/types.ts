export interface TabItem {
  id: string
  label: string
  content?: string
}
export interface TabsProps {
  items: TabItem[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  className?: string
}
