import type { SelectOption } from '../core/option'
import type { AsyncSearchSelectProps as Base } from '../core/select'
export type AsyncSearchSelectProps<O extends SelectOption = SelectOption> = Base<O, AbortSignal> & {
  mountTo?: HTMLElement | string
}
