import type { SelectOption } from '../core/option'
import type { SelectProps as Base } from '../core/select'
import type { OptionView } from '../shared/popup'
import { Single } from '../shared/single'
export type SelectProps<O extends SelectOption = SelectOption> = Base<O> & OptionView<O>
export function Select<O extends SelectOption>(props: SelectProps<O>) {
  return <Single {...props} />
}
