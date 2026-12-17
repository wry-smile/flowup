export type TagVariant = 'default' | 'info' | 'warning'
export interface TagProps {
  variant?: TagVariant
  children: import('@solidjs/web').JSX.Element
  class?: string
}
