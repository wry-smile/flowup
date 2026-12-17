export interface EditableListProps<T extends object> {
  items?: readonly T[]
  defaultItems?: readonly T[]
  itemKey?: (item: T) => string | number
  addButton?: boolean | string
  connectWith?: string
  height?: number | string
  removable?: boolean
  minItems?: number
  removeLabel?: string
  scrollOnAdd?: boolean
  sortable?: boolean | string
  filter?: (item: T) => boolean
  sort?: (a: T, b: T) => number
  onSort?: (items: T[]) => void
  onRemove?: (item: T) => void
  createItem?: () => T
  onChange?: (items: T[]) => void
}

/** Match each previous row at most once. -1 means the adapter must mount a new row. */
export function matchRows<T>(
  previous: readonly T[],
  next: readonly T[],
  key?: (item: T) => string | number,
): number[] {
  if (!key) return next.map((_, index) => (index < previous.length ? index : -1))
  const indices = new Map(previous.map((item, i) => [key(item), i]))
  return next.map(item => {
    const id = key(item)
    const index = indices.get(id)
    indices.delete(id)
    return index ?? -1
  })
}
