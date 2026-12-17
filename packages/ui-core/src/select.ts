import type { ControlStatus, ValueProps } from './control'
import type { SelectOption } from './option'

export interface SelectProps<O extends SelectOption = SelectOption> extends ValueProps<
  O['value'] | null
> {
  id?: string
  options: readonly O[]
  placeholder?: string
  loading?: boolean
  loadingLabel?: string
  emptyLabel?: string
  disabled?: boolean
  clearable?: boolean
  clearLabel?: string
  onClear?: () => void
  onSelect?: (option: O) => void
  popupMinWidth?: number
  status?: ControlStatus
}

export interface SearchSelectProps<O extends SelectOption = SelectOption> extends SelectProps<O> {
  searchPlaceholder?: string
}

export interface AsyncSearchSelectProps<O extends SelectOption, Signal> extends Omit<
  SearchSelectProps<O>,
  'options' | 'loading'
> {
  loadOptions: (query: string, signal: Signal) => Promise<readonly O[]>
  valueLabel?: string
  errorLabel?: string
  retryLabel?: string
  debounceMs?: number
}
