import type { JSX } from '@solidjs/web'
import type { SelectOption } from '../../core/option'
import type { MultiSelectProps as BaseMultiProps } from '../../core/multi-select'
export interface MultiSelectProps<O extends SelectOption = SelectOption> extends BaseMultiProps<O> {
  renderOption?: (option: O, selected: boolean) => JSX.Element
  mountTo?: HTMLElement | string
}
