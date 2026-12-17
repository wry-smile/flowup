import type { SelectOption } from '../core/option'
import type { SearchSelectProps } from '../core/select'
export interface SelectProps<O extends SelectOption = SelectOption> extends SearchSelectProps<O> {
  mountTo?: HTMLElement | string
  search?: boolean
  remote?: boolean
  failed?: boolean
  valueLabel?: string
  onQuery?: (query: string) => void
  onVisible?: (open: boolean) => void
}
