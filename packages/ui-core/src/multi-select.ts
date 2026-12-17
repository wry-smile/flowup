import type { ControlStatus, ValueProps } from './control'

import type { SelectOption } from './option'
export interface MultiSelectProps<O extends SelectOption = SelectOption> extends ValueProps<
  O['value'][]
> {
  id?: string
  disabled?: boolean
  onClear?: () => void
  options: readonly O[]
  placeholder?: string
  status?: ControlStatus
  searchPlaceholder?: string
  clearLabel?: string
  clearable?: boolean
  emptyLabel?: string
  selectedCountText?: (count: number) => string
}
