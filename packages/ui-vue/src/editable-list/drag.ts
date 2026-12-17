import type { EditableListProps } from './types'
export interface EditableListEntry<T extends object> {
  key: number
  data: () => T
  setData: (data: T) => T
  element?: HTMLLIElement
  owner: EditableListState<T>
}

export interface EditableListState<T extends object> {
  entries: () => EditableListEntry<T>[]
  setEntries: (
    next: EditableListEntry<T>[] | ((rows: EditableListEntry<T>[]) => EditableListEntry<T>[]),
  ) => void
  root?: HTMLElement
  options: EditableListProps<T>
}

interface DragState<T extends object> {
  entry: EditableListEntry<T>
  source: EditableListState<T>
  originalIndex: number
}

export let activeDrag: DragState<any> | undefined

export function cancelActiveDrag() {
  const drag = activeDrag
  if (!drag) return
  const currentOwner = drag.entry.owner
  if (currentOwner !== drag.source) {
    currentOwner.setEntries(current => current.filter(entry => entry !== drag.entry))
  }
  drag.entry.owner = drag.source
  drag.source.setEntries(current => {
    const next = current.filter(entry => entry !== drag.entry)
    next.splice(Math.min(drag.originalIndex, next.length), 0, drag.entry)
    return next
  })
  endDrag()
}

export function moveEntry<T extends object>(
  entry: EditableListEntry<T>,
  target: EditableListState<T>,
  before?: EditableListEntry<T>,
) {
  if (entry.owner !== target && !canConnect(entry.owner, target)) return

  entry.owner.setEntries(current => current.filter(item => item !== entry))
  const next = target.entries().filter(item => item !== entry)
  const targetIndex = before ? next.indexOf(before) : -1
  next.splice(targetIndex < 0 ? next.length : targetIndex, 0, entry)
  entry.owner = target
  target.setEntries(next)
  entry.element?.scrollIntoView?.({ block: 'nearest' })
}

export function canConnect<T extends object>(
  source: EditableListState<T>,
  target: EditableListState<T>,
) {
  if (source === target) return true
  const selector = source.options.connectWith
  return Boolean(selector && target.root?.matches(selector))
}

function escape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  event.stopImmediatePropagation()
  event.preventDefault()
  cancelActiveDrag()
}

function endDrag() {
  window.removeEventListener('keydown', escape, true)
  window.removeEventListener('dragend', cancelActiveDrag, true)
  activeDrag = undefined
}

export function beginDrag<T extends object>(entry: EditableListEntry<T>) {
  cancelActiveDrag()
  activeDrag = { entry, source: entry.owner, originalIndex: entry.owner.entries().indexOf(entry) }
  window.addEventListener('keydown', escape, true)
  window.addEventListener('dragend', cancelActiveDrag, true)
}

export function finishDrop<T extends object>(target: EditableListState<T>) {
  const drag = activeDrag
  if (!drag || drag.entry.owner !== target) return
  endDrag()

  for (const state of new Set([drag.source, target])) {
    const items = state.entries().map(entry => entry.data())
    state.options.onSort?.(items)
    state.options.onChange?.(items)
  }
}

let serial = 0
export function nextRowKey() {
  return ++serial
}
