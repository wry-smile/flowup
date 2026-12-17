import type { SelectOption } from '../core/option'
import type { SearchSelectProps as Base } from '../core/select'
import type { OptionView } from '../shared/popup'
import { Single } from '../shared/single'
export type SearchSelectProps<O extends SelectOption = SelectOption> = Base<O> & OptionView<O>
export function SearchSelect<O extends SelectOption>(props: SearchSelectProps<O>) {
  return <Single {...props} search />
}
