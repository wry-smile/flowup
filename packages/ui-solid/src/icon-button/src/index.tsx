import { iconButtonBase } from '../../browser/action-styles'
import type { IconButtonProps } from './types'
export function IconButton(props: IconButtonProps) {
  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      aria-label={props.label}
      title={props.label}
      class={`${iconButtonBase} ${props.class ?? ''}`}
    />
  )
}
