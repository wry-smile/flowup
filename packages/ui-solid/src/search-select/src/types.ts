import type { SelectOption } from '../../core/option'
import type { SearchSelectProps as BaseProps } from '../../core/select'
import type { SelectView } from '../../shared/select'
export interface SearchSelectProps<O extends SelectOption = SelectOption>
  extends BaseProps<O>, SelectView<O> {}
