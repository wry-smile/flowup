import {
  listRoot,
  listHeader,
  listRow,
  listHandle,
  listRemove,
  listFooter,
  listAction,
} from '../browser/list-styles'
import { matchRows } from '../core/list'
import {
  useLayoutEffect,
  useImperativeHandle,
  useReducer,
  useRef,
  useState,
  type DragEvent,
} from 'react'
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

let rowId = 0
export function EditableList<T extends object>(props: EditableListProps<T>) {
  const [, refresh] = useReducer(n => n + 1, 0)
  const [state] = useState(() => {
    let rows: EditableListEntry<T>[] = []
    const store: EditableListState<T> = {
      entries: () => rows,
      setEntries(next) {
        rows = typeof next === 'function' ? next(rows) : next
        refresh()
      },
      options: props,
    }
    rows = (('items' in props ? props.items : props.defaultItems) ?? []).map(item =>
      createEntry(item, store),
    )
    return store
  })
  const { entries, setEntries } = state
  useLayoutEffect(() => {
    state.options = props
  })
  const controlled = 'items' in props
  useLayoutEffect(() => {
    if (!controlled) return
    const items = props.items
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
  }, [controlled, props.items, props.itemKey, state])
  const filterRef = useRef(props.filter ?? null)
  const container = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const dragAllowed = useRef(false)
  const visibleEntries = () =>
    entries().filter(entry => !filterRef.current || filterRef.current(entry.data()))
  const getContainer = () => container.current!
  const getViewport = () => viewport.current!
  function emitChange(sorted = false) {
    const items = entries().map(entry => entry.data())
    if (sorted) props.onSort?.(items)
    props.onChange?.(items)
  }

  function createEntry(data: T, owner = state): EditableListEntry<T> {
    const entry: EditableListEntry<T> = {
      key: ++rowId,
      data: () => data,
      setData(next) {
        data = next
        entry.owner.setEntries(rows => rows)
        return data
      },
      owner,
    }
    return entry
  }
  function addItem(data?: T) {
    const entry = createEntry(data ?? props.createItem?.() ?? ({} as T))
    setEntries(current => [...current, entry])
    if (props.scrollOnAdd !== false) {
      requestAnimationFrame(() => entry.element?.scrollIntoView?.({ block: 'nearest' }))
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
    if (!dragAllowed.current) {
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
      state.options.resize?.()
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
      if (filter !== undefined) {
        filterRef.current = filter
        refresh()
      }

      return visibleEntries().length
    },
    show(item) {
      const entry = entries().find(candidate => candidate.data() === item)
      entry?.element?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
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

  useImperativeHandle(props.ref, () => handle)
  useLayoutEffect(() => {
    if (props.height !== undefined) handle.height(props.height)
  }, [props.height])
  useLayoutEffect(() => {
    state.root = getContainer()
    const resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => {
            state.options.resize?.()
            entries().forEach((entry, index) => {
              if (entry.element) state.options.resizeItem?.(entry.element, index)
            })
          })
    resizeObserver?.observe(getContainer())
    return () => {
      resizeObserver?.disconnect()

      if (activeDrag?.source === state || activeDrag?.entry.owner === state) cancelActiveDrag()
    }
  }, [state])

  return (
    <div
      ref={container}
      className={`${listRoot} ${props.className ?? ''}`}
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
        dragAllowed.current = Boolean(sortable && (event.target as HTMLElement).closest(selector))
      }}
    >
      {props.header && <div className={listHeader}>{props.header}</div>}
      <div ref={viewport} className="min-h-0 w-full min-w-0 flex-1 overflow-auto">
        <ol className="m-0 list-none divide-y divide-(--fui-border-soft) p-0">
          {visibleEntries().map((entry, index) => (
            <li
              key={entry.key}
              ref={element => {
                entry.element = element ?? undefined
              }}
              className={listRow}
              draggable={props.sortable ? 'true' : 'false'}
              onDragStart={event => startDrag(event, entry)}
              onDragEnd={() => {
                if (activeDrag?.entry === entry) cancelActiveDrag()
                dragAllowed.current = false
              }}
            >
              {props.sortable === true && (
                <span className={listHandle} data-editable-handle aria-label="Drag item">
                  ⠿
                </span>
              )}
              <div className="w-full min-w-0 flex-1 p-2">
                {props.renderItem({
                  item: entry.data(),
                  index,
                  onChange(data) {
                    entry.setData(data)
                    emitChange()
                  },
                })}
              </div>
              {props.removable !== false && entries().length > (props.minItems ?? 0) && (
                <button
                  type="button"
                  className={listRemove}
                  title={props.removeLabel ?? 'Remove item'}
                  aria-label={props.removeLabel ?? 'Remove item'}
                  onClick={() => removeEntry(entry)}
                >
                  <svg
                    className="size-5 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4h8v2" />
                    <path d="m19 6-1 14H6L5 6" />
                    <path d="M10 11v5M14 11v5" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>
      {(props.addButton !== false || (props.buttons?.length ?? 0) > 0) && (
        <div className={listFooter}>
          {props.addButton !== false && (
            <button type="button" className={listAction} onClick={() => addItem()}>
              <span aria-hidden="true">+</span>
              {typeof props.addButton === 'string' ? props.addButton : 'Add item'}
            </button>
          )}
          {(props.buttons ?? []).map((button, i) => (
            <button
              type="button"
              className={listAction}
              key={i}
              title={button.title}
              onClick={event => button.click?.call(handle, event)}
            >
              {button.icon &&
                (button.icon?.includes(' ') ? (
                  <i className={button.icon} aria-hidden="true" />
                ) : (
                  <span aria-hidden="true">{button.icon}</span>
                ))}
              {button.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
