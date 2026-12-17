import {
  listRoot,
  listHeader,
  listRow,
  listHandle,
  listRemove,
  listFooter,
  listAction,
} from '../../browser/list-styles'
import { matchRows } from '../../core/list'
import { For, Show, createEffect, untrack, createSignal, flush, onSettled } from 'solid-js'
import {
  activeDrag,
  beginDrag,
  finishDrop,
  cancelActiveDrag,
  moveEntry,
  canConnect,
  type EditableListEntry,
  type EditableListState,
} from './drag'

import type { EditableListHandle, EditableListProps } from './types'

export function EditableList<T extends object>(props: EditableListProps<T>) {
  const state: EditableListState<T> = {
    entries: () => entries(),
    setEntries: next => setEntries(next),
    options: props,
  }
  const [entries, setEntries] = createSignal<EditableListEntry<T>[]>(
    untrack(() => ('items' in props ? props.items : props.defaultItems) ?? []).map(createEntry),
  )
  if ('items' in props)
    createEffect(
      () => props.items,
      items => {
        if (activeDrag && (activeDrag.source === state || activeDrag.entry.owner === state))
          cancelActiveDrag()
        const current = entries()
        const incoming = items ?? []
        const matches = matchRows(
          current.map(entry => entry.data()),
          incoming,
          props.itemKey,
        )
        const next = incoming.map((item, i) => {
          const entry = current[matches[i]]
          if (!entry) return createEntry(item)
          if (entry.data() !== item) entry.setData(item)
          return entry
        })
        if (next.length !== current.length || next.some((entry, i) => entry !== current[i]))
          setEntries(next)
      },
    )
  const [activeFilter, setActiveFilter] = createSignal<((item: T) => boolean) | null>(
    () => props.filter ?? null,
  )
  let container: HTMLDivElement | undefined
  let viewport: HTMLDivElement | undefined
  let dragAllowed = false
  let resizeObserver: ResizeObserver | undefined

  const visibleEntries = () =>
    entries().filter(entry => !activeFilter() || activeFilter()!(entry.data()))
  const getContainer = () => {
    if (!container) throw new Error('EditableList is not mounted')
    return container
  }
  const getViewport = () => {
    if (!viewport) throw new Error('EditableList is not mounted')
    return viewport
  }

  function emitChange(sorted = false) {
    flush()
    const items = entries().map(entry => entry.data())
    if (sorted) props.onSort?.(items)
    props.onChange?.(items)
  }

  function createEntry(data: T): EditableListEntry<T> {
    const [getData, setData] = createSignal<T>(() => data)
    return { data: getData, setData, owner: state }
  }

  function addItem(data?: T) {
    const entry = createEntry(data ?? props.createItem?.() ?? ({} as T))
    setEntries(current => [...current, entry])
    if (props.scrollOnAdd !== false) {
      requestAnimationFrame(() => entry.element?.scrollIntoView({ block: 'nearest' }))
    }
    emitChange()
    return entry
  }

  function removeEntry(entry: EditableListEntry<T>) {
    if (entries().length <= (props.minItems ?? 0)) return
    setEntries(current => current.filter(item => item !== entry))
    props.onRemove?.(entry.data())
    emitChange()
  }

  function startDrag(event: DragEvent, entry: EditableListEntry<T>) {
    const sortable = props.sortable
    if (!sortable) {
      event.preventDefault()
      return
    }
    // The browser retargets dragstart to the draggable row (the ancestor),
    // so use the handle recorded on pointerdown instead of checking target here.
    if (!dragAllowed) {
      event.preventDefault()
      return
    }

    const element = entry.element
    if (!element?.parentNode) return
    beginDrag(entry)
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
  }

  const handle: EditableListHandle<T> = {
    addItem(item) {
      addItem(item)
    },
    addItems(items) {
      for (const item of items) addItem(item)
    },
    removeItem(item) {
      const entry = entries().find(candidate => candidate.data() === item)
      if (entry) removeEntry(entry)
    },
    width(value) {
      if (value === undefined) return getContainer().getBoundingClientRect().width
      getContainer().style.width = typeof value === 'number' ? `${value}px` : value
      return getContainer().getBoundingClientRect().width
    },
    height(value) {
      if (value === undefined) return getContainer().getBoundingClientRect().height
      if (value === 'auto') {
        getContainer().style.height = 'auto'
        getViewport().style.overflowY = 'visible'
      } else {
        getContainer().style.height = typeof value === 'number' ? `${value}px` : value
        getViewport().style.overflowY = 'auto'
      }
      props.resize?.()
      return getContainer().getBoundingClientRect().height
    },
    items() {
      return entries().map(entry => entry.data())
    },
    empty() {
      setEntries(current => current.slice(0, Math.max(0, props.minItems ?? 0)))
      emitChange()
    },
    filter(filter) {
      if (filter !== undefined) setActiveFilter(() => filter)
      flush()
      return visibleEntries().length
    },
    show(item) {
      const entry = entries().find(candidate => candidate.data() === item)
      entry?.element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    },
    sort(sort) {
      const comparator = sort ?? props.sort
      if (!comparator) return
      setEntries(current => [...current].sort((a, b) => comparator(a.data(), b.data())))
      emitChange(true)
    },
    length() {
      return entries().length
    },
    cancel: cancelActiveDrag,
  }

  onSettled(() => {
    state.root = getContainer()
    if (props.height !== undefined) handle.height(props.height)
    props.ref?.(handle)
    resizeObserver = new ResizeObserver(() => {
      props.resize?.()
      entries().forEach((entry, index) => {
        if (entry.element) props.resizeItem?.(entry.element, index)
      })
    })
    resizeObserver.observe(getContainer())
    return () => {
      resizeObserver?.disconnect()
      props.ref?.()
      if (activeDrag?.source === state || activeDrag?.entry.owner === state) cancelActiveDrag()
    }
  })

  return (
    <div
      ref={element => (container = element)}
      class={`${listRoot} ${props.class ?? ''}`}
      onDragOver={event => {
        const drag = activeDrag
        if (!drag || !canConnect(drag.source, state)) return
        event.preventDefault()
        const target = (event.target as HTMLElement).closest('li') as HTMLLIElement | null
        const before = target ? entries().find(entry => entry.element === target) : undefined
        if (before === drag.entry) return
        moveEntry(drag.entry, state, before)
      }}
      onDrop={event => {
        if (activeDrag?.entry.owner !== state) return
        event.preventDefault()
        finishDrop(state)
      }}
      onPointerDown={event => {
        const sortable = props.sortable
        const selector = typeof sortable === 'string' ? sortable : '[data-editable-handle]'
        dragAllowed = Boolean(sortable && (event.target as HTMLElement).closest(selector))
      }}
    >
      <Show when={props.header}>
        <div class={listHeader}>{props.header}</div>
      </Show>
      <div
        ref={element => (viewport = element)}
        class="min-h-0 w-full min-w-0 flex-1 overflow-auto"
      >
        <ol class="m-0 list-none divide-y divide-(--fui-border-soft) p-0">
          <For each={visibleEntries()}>
            {(entry, index) => (
              <li
                ref={element => (entry.element = element)}
                class={listRow}
                draggable={props.sortable ? 'true' : 'false'}
                onDragStart={event => startDrag(event, entry)}
                onDragEnd={() => {
                  if (activeDrag?.entry === entry) cancelActiveDrag()
                  dragAllowed = false
                }}
              >
                <Show when={props.sortable === true}>
                  <span class={listHandle} data-editable-handle aria-label="Drag item">
                    ⠿
                  </span>
                </Show>
                <div class="w-full min-w-0 flex-1 p-2">
                  {props.renderItem({
                    item: entry.data,
                    index,
                    onChange(data) {
                      entry.setData(data)
                      emitChange()
                    },
                  })}
                </div>
                <Show when={props.removable !== false && entries().length > (props.minItems ?? 0)}>
                  <button
                    type="button"
                    class={listRemove}
                    title={props.removeLabel ?? 'Remove item'}
                    aria-label={props.removeLabel ?? 'Remove item'}
                    onClick={() => removeEntry(entry)}
                  >
                    <svg
                      class="size-5 shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      aria-hidden="true"
                    >
                      <path d="M3 6h18" />
                      <path d="M8 6V4h8v2" />
                      <path d="m19 6-1 14H6L5 6" />
                      <path d="M10 11v5M14 11v5" />
                    </svg>
                  </button>
                </Show>
              </li>
            )}
          </For>
        </ol>
      </div>
      <Show when={props.addButton !== false || (props.buttons?.length ?? 0) > 0}>
        <div class={listFooter}>
          <Show when={props.addButton !== false}>
            <button type="button" class={listAction} onClick={() => addItem()}>
              <span aria-hidden="true">+</span>
              {typeof props.addButton === 'string' ? props.addButton : 'Add item'}
            </button>
          </Show>
          <For each={props.buttons ?? []}>
            {button => (
              <button
                type="button"
                class={listAction}
                title={button.title}
                onClick={event => button.click?.call(handle, event)}
              >
                <Show when={button.icon}>
                  {button.icon?.includes(' ') ? (
                    <i class={button.icon} aria-hidden="true" />
                  ) : (
                    <span aria-hidden="true">{button.icon}</span>
                  )}
                </Show>
                {button.label}
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}
