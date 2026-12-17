// This fixture compiles with only the ES library. Framework types must stay in adapters.
import type { SelectProps, AsyncSearchSelectProps } from '../src/select'
import type { MultiSelectProps } from '../src/multi-select'
import type { TreeSelectProps } from '../src/tree'
import type { InputNumberProps } from '../src/number'
import type { EditableListProps } from '../src/list'
import type { TypedInputProps, TypedInputType, TypedInputValue } from '../src/typed-input'

type Device = { label: string; value: number; serial: string }
type Equal<A, B> = [A, B] extends [B, A] ? true : false
type Assert<T extends true> = T
type Change<P extends { onChange?: (...args: never[]) => void }> = Parameters<
  NonNullable<P['onChange']>
>

export type ContractChecks = [
  Assert<Equal<Change<SelectProps<Device>>, [number | null]>>,
  Assert<Equal<Parameters<NonNullable<SelectProps<Device>['onSelect']>>, [Device]>>,
  Assert<Equal<Change<AsyncSearchSelectProps<Device, { aborted: boolean }>>, [number | null]>>,
  Assert<Equal<Change<MultiSelectProps<Device>>, [number[]]>>,
  Assert<Equal<Change<TreeSelectProps<boolean>>, [boolean | null]>>,
  Assert<Equal<Change<InputNumberProps>, [number | null]>>,
  Assert<Equal<Change<EditableListProps<Device>>, [Device[]]>>,
  Assert<Equal<Change<TypedInputProps>, [TypedInputValue, TypedInputType]>>,
]
