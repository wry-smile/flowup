import type { ButtonHTMLAttributes } from 'react'
export type ButtonVariant = 'default' | 'primary' | 'danger'
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
}
