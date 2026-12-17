import type { JSX } from '@solidjs/web'
export type ButtonVariant = 'default' | 'primary' | 'danger'
export interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}
