import type { JSX } from '@solidjs/web'
import type { OptionValue } from '../../core/option'
import type { TreeOption, TreeSelectProps as BaseTreeProps } from '../../core/tree'
export type { TreeOption } from '../../core/tree'
export interface TreeSelectProps<T extends OptionValue = OptionValue> extends BaseTreeProps<T> {
  renderOption?: (option: TreeOption<T>, selected: boolean, path: string) => JSX.Element
  mountTo?: HTMLElement | string
}
