import type { ValueProps } from './control'
export interface RangeInputProps extends ValueProps<number> {
  id?: string
  min?: number
  max?: number
  step?: number
  unit?: string
  disabled?: boolean
  showValue?: boolean
}
