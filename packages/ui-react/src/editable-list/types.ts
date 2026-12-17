import type { EditableListProps as BaseListProps } from '../core/list'
import type { Ref } from 'react'
import type { ReactNode } from 'react'

export interface EditableListItemProps<T> {
  item: T
  index: number
  onChange: (item: T) => void
}

export type EditableListRow = HTMLElement

export interface EditableListEvent {
  preventDefault(): void
  stopPropagation(): void
}

export interface EditableListButton<T extends object = Record<string, unknown>> {
  label?: string
  icon?: string
  title?: string
  click?: (this: EditableListHandle<T>, event: EditableListEvent) => void
}

export interface EditableListHandle<T extends object> {
  addItem(item?: T): void
  addItems(items: T[]): void
  removeItem(item: T): void
  width(value?: number | string): number
  height(value?: number | string): number
  items(): T[]
  empty(): void
  filter(filter?: ((item: T) => boolean) | null): number
  show(item: T): void
  sort(sort?: (a: T, b: T) => number): void
  length(): number
  cancel(): void
}

export interface EditableListProps<T extends object> extends BaseListProps<T> {
  buttons?: EditableListButton<T>[]
  header?: ReactNode
  resize?: () => void
  resizeItem?: (row: HTMLElement, index: number) => void
  className?: string
  renderItem: (props: EditableListItemProps<T>) => ReactNode
  ref?: Ref<EditableListHandle<T>>
}
