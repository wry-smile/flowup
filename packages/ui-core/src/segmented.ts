import type { ValueProps, ControlStatus } from './control'
import type { OptionValue } from './option'

export interface SegmentedOption {
  label: string
  value: OptionValue
  disabled?: boolean
}

export interface SegmentedProps extends ValueProps<OptionValue | null> {
  disabled?: boolean
  options: Array<string | SegmentedOption>
  status?: ControlStatus
}
