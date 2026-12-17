import { iconButtonBase } from '../browser/action-styles'
import type { IconButtonProps } from './types'
export function IconButton(props: IconButtonProps) {
  const { label, ...native } = props
  return (
    <button
      {...native}
      type={props.type ?? 'button'}
      aria-label={label}
      title={label}
      className={`${iconButtonBase} ${props.className ?? ''}`}
    />
  )
}
