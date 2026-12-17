import type { JSX } from '@solidjs/web'
import type { SelectOption } from '../core/option'
import type { SelectProps as BaseSelectProps } from '../core/select'
export interface SelectView<O extends SelectOption> {
  renderOption?: (option: O, selected: boolean) => JSX.Element
  renderValue?: (option: O) => JSX.Element
  mountTo?: HTMLElement | string
}
export interface SelectProps<O extends SelectOption = SelectOption>
  extends BaseSelectProps<O>, SelectView<O> {}
