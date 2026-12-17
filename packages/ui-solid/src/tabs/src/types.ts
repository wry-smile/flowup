export interface TabItem {
  id: string
  label: string
  content: import('@solidjs/web').JSX.Element
}
export interface TabsProps {
  items: TabItem[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  class?: string
}
