import type { ValueProps, ControlStatus } from './control'
import type { OptionValue } from './option'

export interface ChoiceOption {
  label: string
  value?: OptionValue
  disabled?: boolean
}

export interface CheckboxGroupProps extends ValueProps<OptionValue[]> {
  disabled?: boolean
  options: ChoiceOption[]
  status?: ControlStatus
}
