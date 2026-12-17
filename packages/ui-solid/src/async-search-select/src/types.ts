import type { SelectOption } from '../../core/option'
import type { AsyncSearchSelectProps as BaseProps } from '../../core/select'
import type { SelectView } from '../../shared/select'
export interface AsyncSearchSelectProps<O extends SelectOption = SelectOption>
  extends BaseProps<O, AbortSignal>, SelectView<O> {}
