import {
  treeTrigger,
  triggerClass,
  popupClass,
  optionClass,
  clearSelection,
  searchBox,
  searchInputClass,
  multiTrigger,
  clearTags,
  listViewport,
} from '../browser/select-styles'
import { Icon } from '../icons'
import { focusOption } from '../browser/navigation'
import { useId, useLayoutEffect, useRef, useState, type ReactNode, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { mountOverlay } from '../browser/overlay'
import { autoPositionPopup } from '../browser/floating'
import type { ControlStatus } from '../core/control'
import type { SelectOption } from '../core/option'

export interface PopupView {
  mountTo?: HTMLElement | string
}
export interface OptionView<O> extends PopupView {
  renderOption?: (option: O, selected: boolean) => ReactNode
  renderValue?: (option: O) => ReactNode
}
interface PopupProps extends PopupView {
  id?: string
  status?: ControlStatus
  disabled?: boolean
  placeholder?: string
  label: ReactNode
  clearLabel?: string
  clear?: () => void
  popupMinWidth?: number
  tree?: boolean
  multiple?: boolean
  loading?: boolean
  search?: boolean
  children: (query: string, close: () => void) => ReactNode
  searchPlaceholder?: string
}

export function Popup(props: PopupProps) {
  const [open, setOpen] = useState(false)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [query, setQuery] = useState('')
  const anchor = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  const close = () => {
    setOpen(false)
    setQuery('')
  }
  const visible = open && !props.disabled
  useLayoutEffect(() => {
    if (!visible) {
      setHost(null)
      if (props.disabled) close()
      return
    }
    const layer = mountOverlay(anchor.current!, close, props.mountTo)
    setHost(layer.host)
    return layer.dispose
  }, [visible, props.mountTo, props.disabled])
  useLayoutEffect(() => {
    if (!panel.current || !visible || !host) return
    const popup = panel.current
    const stop = autoPositionPopup(anchor.current!, popup, {
      matchWidth: props.popupMinWidth === undefined,
      minWidth: props.popupMinWidth,
    })
    popup.querySelector<HTMLElement>('input,button[aria-selected=true]:enabled')?.focus()
    if (!popup.contains(document.activeElement))
      popup.querySelector<HTMLElement>('button:enabled')?.focus()
    return stop
  }, [visible, host, props.popupMinWidth])
  function navigate(e: KeyboardEvent) {
    if (e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'Tab') {
      close()
      return
    }
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
      e.preventDefault()
      panel.current
        ?.querySelector<HTMLButtonElement>(
          'button[role=option]:enabled,button[role=treeitem]:enabled',
        )
        ?.click()
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    e.stopPropagation()
    if (!open) {
      setOpen(true)
      return
    }
    if (panel.current) focusOption(panel.current, e.key === 'ArrowDown')
  }
  return (
    <div
      ref={anchor}
      className={
        props.multiple
          ? 'relative w-full'
          : props.search
            ? 'group relative w-full'
            : 'group relative w-full max-w-full min-w-0'
      }
    >
      {props.multiple ? (
        <div
          role="combobox"
          id={props.id}
          aria-haspopup="listbox"
          aria-expanded={visible}
          aria-controls={visible ? id : undefined}
          aria-disabled={props.disabled}
          tabIndex={props.disabled ? -1 : 0}
          data-fui-status={props.status}
          className={multiTrigger}
          onClick={() => {
            if (!props.disabled) visible ? close() : setOpen(true)
          }}
          onKeyDown={e => {
            if (props.disabled || e.target !== e.currentTarget) return
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              visible ? close() : setOpen(true)
            } else navigate(e)
          }}
        >
          {props.label}
          {props.clear && !props.disabled && (
            <button
              type="button"
              aria-label={props.clearLabel ?? 'Clear selection'}
              className={clearTags}
              onClick={e => {
                e.stopPropagation()
                props.clear?.()
              }}
            >
              <Icon name="close" className="size-3.5" />
            </button>
          )}
          <Icon name="chevron-down" className="ml-1 size-4 shrink-0 text-(--fui-interactive)" />
        </div>
      ) : (
        <>
          <button
            type="button"
            id={props.id}
            aria-haspopup={props.tree ? 'tree' : 'listbox'}
            aria-expanded={visible}
            aria-controls={visible ? id : undefined}
            aria-busy={!!props.loading}
            disabled={props.disabled}
            data-fui-status={props.status}
            className={
              props.tree
                ? treeTrigger
                : `${triggerClass} disabled:cursor-not-allowed disabled:opacity-60`
            }
            onClick={() => (visible ? close() : setOpen(true))}
            onKeyDown={navigate}
          >
            {props.tree ? (
              <span className="min-w-0 flex-1 truncate text-left">
                <span className={props.label == null ? 'text-(--fui-text-subtle)' : ''}>
                  {props.label ?? props.placeholder ?? 'Select...'}
                </span>
              </span>
            ) : (
              <span
                className={`min-w-0 flex-1 truncate text-left ${props.label == null ? 'text-(--fui-text-subtle)' : ''}`}
              >
                {props.label ?? props.placeholder ?? 'Select...'}
              </span>
            )}
            {props.loading ? (
              <Icon
                name="spinner"
                className="size-4 shrink-0 animate-spin text-(--fui-interactive)"
              />
            ) : (
              <Icon name="chevron-down" className="size-4 shrink-0 text-(--fui-interactive)" />
            )}
          </button>
          {props.clear && !props.disabled && !props.loading && (
            <button
              type="button"
              aria-label={props.clearLabel ?? 'Clear selection'}
              className={clearSelection}
              onClick={() => {
                props.clear?.()
                close()
              }}
            >
              <Icon name="close" className="size-3.5" />
            </button>
          )}
        </>
      )}
      {visible &&
        host &&
        createPortal(
          <div
            ref={panel}
            id={id}
            role={props.search ? undefined : 'listbox'}
            aria-busy={props.search ? undefined : !!props.loading}
            className={props.search ? popupClass : popupClass + ' py-1'}
            onKeyDown={navigate}
          >
            {props.search && (
              <div className="border-b border-(--fui-border-soft) p-1.5">
                <div className={searchBox}>
                  <Icon
                    name="search"
                    className={
                      props.multiple
                        ? 'mr-1.5 size-3.5 text-(--fui-text-subtle)'
                        : 'mr-1.5 size-3.5 shrink-0 text-(--fui-text-subtle)'
                    }
                  />
                  <input
                    className={searchInputClass}
                    aria-label={props.searchPlaceholder ?? 'Search options'}
                    placeholder={
                      props.searchPlaceholder ?? (props.tree ? 'Filter...' : 'Search...')
                    }
                    value={query}
                    onChange={e => setQuery(e.currentTarget.value)}
                  />
                </div>
              </div>
            )}
            {props.children(query, close)}
          </div>,
          host,
        )}
    </div>
  )
}
export function Options<O extends SelectOption>(props: {
  plain?: boolean
  options: readonly O[]
  multiple?: boolean
  isSelected: (option: O) => boolean
  choose: (option: O) => void
  emptyLabel?: string
  loading?: boolean
  loadingLabel?: string
  renderOption?: OptionView<O>['renderOption']
}) {
  const content = (
    <>
      {' '}
      {props.loading || !props.options.length ? (
        <div role="status" className="px-3 py-5 text-center text-[12px] text-(--fui-text-subtle)">
          {props.loading ? (props.loadingLabel ?? 'Loading…') : (props.emptyLabel ?? 'No options')}
        </div>
      ) : (
        props.options.map(option => {
          const selected = props.isSelected(option)
          const label = props.renderOption ? props.renderOption(option, selected) : option.label
          return (
            <button
              type="button"
              role="option"
              aria-selected={selected}
              key={typeof option.value + String(option.value)}
              disabled={option.disabled}
              className={
                props.multiple
                  ? `flex h-(--fui-button-height) w-full items-center px-2.5 text-left hover:bg-(--fui-surface-muted) ${selected ? 'bg-(--fui-surface-muted)' : ''} disabled:cursor-not-allowed disabled:opacity-50`
                  : `${optionClass} ${selected ? 'bg-(--fui-surface-selected)' : ''} disabled:cursor-not-allowed disabled:opacity-50`
              }
              onClick={() => props.choose(option)}
            >
              {props.multiple && (
                <span
                  className={`mr-2 flex size-[15px] shrink-0 items-center justify-center rounded-[2px] border ${selected ? 'border-(--fui-interactive) bg-(--fui-interactive)' : 'border-(--fui-text-disabled) bg-(--fui-surface)'}`}
                >
                  <Icon
                    name="check"
                    className={`size-[11px] text-white ${selected ? '' : 'hidden'}`}
                  />
                </span>
              )}
              {props.plain ? (
                <span className="min-w-0 flex-1 truncate">{label}</span>
              ) : props.multiple ? (
                <span className="text-[13px]">{label}</span>
              ) : (
                label
              )}
            </button>
          )
        })
      )}
    </>
  )
  return props.plain ? (
    content
  ) : (
    <div
      role="listbox"
      aria-multiselectable={props.multiple}
      aria-busy={!!props.loading}
      className={listViewport}
    >
      {content}
    </div>
  )
}
