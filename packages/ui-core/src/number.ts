import type { ControlStatus, ValueProps } from './control'

export interface InputNumberProps extends ValueProps<number | null> {
  id?: string
  placeholder?: string
  min?: number
  max?: number
  step?: number
  precision?: number
  increaseLabel?: string
  decreaseLabel?: string
  clearable?: boolean
  clearLabel?: string
  onClear?: () => void
  unit?: string
  disabled?: boolean
  status?: ControlStatus
}

export type NumberInputProps = InputNumberProps

export function normalizeNumber(value: number, precision?: number): number | null {
  if (!Number.isFinite(value)) return null
  return precision === undefined
    ? value
    : Number(value.toFixed(Math.max(0, Math.min(100, precision))))
}
