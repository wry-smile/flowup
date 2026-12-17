export type TagVariant = 'default' | 'info' | 'warning'
export interface TagProps {
  variant?: TagVariant
  children: import('react').ReactNode
  className?: string
}
