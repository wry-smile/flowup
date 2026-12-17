import { buttonBase, variants } from '../../browser/action-styles'
import type { ButtonProps } from './types'
export function Button(props: ButtonProps) {
  const variant = () => props.variant ?? 'default'
  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      class={`${buttonBase} ${variants[variant()]} ${props.class ?? ''}`}
    />
  )
}
