import type { ValueProps, ControlStatus } from './control'

export interface TextInputProps extends ValueProps<string> {
  id?: string
  placeholder?: string
  description?: string
  disabled?: boolean
  onClear?: () => void
  clearable?: boolean
  clearLabel?: string
  status?: ControlStatus
}
