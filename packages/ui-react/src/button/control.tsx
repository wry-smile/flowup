import { buttonBase, variants } from '../browser/action-styles'
import type { ButtonProps } from './types'
export function Button(props: ButtonProps) {
  const { variant, ...native } = props
  return (
    <button
      {...native}
      type={props.type ?? 'button'}
      className={`${buttonBase} ${variants[variant ?? 'default']} ${props.className ?? ''}`}
    />
  )
}
