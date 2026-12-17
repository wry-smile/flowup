import { tagBase } from '../browser/action-styles'
import type { TagProps } from './types'

export function Tag(props: TagProps) {
  const variant = () => props.variant ?? 'default'
  return (
    <span
      data-fui-tone={variant() === 'default' ? undefined : variant()}
      className={`${tagBase} ${variant() === 'default' ? 'border-(--fui-border-soft) bg-(--fui-surface-muted) text-(--fui-text-muted)' : ''} ${props.className ?? ''}`}
    >
      {props.children}
    </span>
  )
}
export const Badge = Tag
