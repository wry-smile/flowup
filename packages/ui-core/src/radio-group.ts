import type { ValueProps, ControlStatus } from './control'
import type { OptionValue } from './option'

export interface ChoiceOption {
  label: string
  value?: OptionValue
  status?: ControlStatus
  disabled?: boolean
}

export interface RadioGroupProps extends ValueProps<OptionValue | null> {
  name: string
  disabled?: boolean
  options: ChoiceOption[]
  status?: ControlStatus
}
