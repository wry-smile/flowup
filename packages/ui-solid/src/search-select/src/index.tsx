import {
  triggerClass,
  popupClass,
  optionClass,
  clearSelection,
  searchBox,
  searchInputClass,
  listViewport,
} from '../../browser/select-styles'
import { filterOptions } from '../../core/option'
import { createPopup } from '../../shared/popup'
import { createValue } from '../../shared/value'
import { For, Show, createSignal } from 'solid-js'
import { Portal } from '@solidjs/web'

import type { SelectOption } from '../../core/option'
import type { SearchSelectProps } from './types'

import { Icon } from '../../icons'

export function SearchSelect<O extends SelectOption>(props: SearchSelectProps<O>) {
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal('')
  let searchInput!: HTMLInputElement
  let container!: HTMLDivElement

  const [selected, change] = createValue<O['value'] | null>(props, null)
  const selectedOption = () => props.options.find(option => option.value === selected())
  const selectedLabel = () => selectedOption()?.label
  const hasValue = () => selected() !== null
  const filtered = () => filterOptions(props.options, query())

  const {
    host: portalHost,
    setElement: setPopupElement,
    navigate,
  } = createPopup(
    open,
    () => container,
    () => setOpen(false),
    props,
  )

  function toggle() {
    const willOpen = !open()
    setOpen(willOpen)
    if (willOpen) queueMicrotask(() => searchInput?.focus())
  }

  function choose(option: O) {
    if (props.disabled || option.disabled) return
    change(option.value)
    props.onSelect?.(option)
    setQuery('')
    setOpen(false)
  }

  function clear(event: MouseEvent) {
    event.stopPropagation()
    change(null)
    props.onClear?.()
    setQuery('')
    setOpen(false)
  }

  return (
    <div ref={element => (container = element)} id={props.id} class="group relative w-full">
      <button
        type="button"
        onKeyDown={navigate}
        aria-haspopup="listbox"
        data-fui-status={props.status}
        aria-expanded={open() ? 'true' : 'false'}
        aria-busy={props.loading ? 'true' : 'false'}
        disabled={props.disabled}
        onClick={toggle}
        class={`${triggerClass} disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span
          class={`min-w-0 flex-1 truncate text-left ${selectedLabel() ? '' : 'text-(--fui-text-subtle)'}`}
        >
          {selectedOption() && props.renderValue
            ? props.renderValue(selectedOption()!)
            : (selectedLabel() ?? props.placeholder ?? 'Select...')}
        </span>
        <Show
          when={props.loading}
          fallback={<Icon name="chevron-down" class="size-4 shrink-0 text-(--fui-interactive)" />}
        >
          <Icon name="spinner" class="size-4 shrink-0 animate-spin text-(--fui-interactive)" />
        </Show>
      </button>
      <Show when={props.clearable && hasValue() && !props.loading && !props.disabled}>
        <button
          type="button"
          aria-label={props.clearLabel ?? 'Clear selection'}
          onClick={clear}
          class={clearSelection}
        >
          <Icon name="close" class="size-3.5" />
        </button>
      </Show>
      <Show when={open() && portalHost()}>
        <Portal mount={portalHost()!}>
          <div ref={element => setPopupElement(element)} onKeyDown={navigate} class={popupClass}>
            <div class="border-b border-(--fui-border-soft) p-1.5">
              <div class={searchBox}>
                <Icon name="search" class="mr-1.5 size-3.5 shrink-0 text-(--fui-text-subtle)" />
                <input
                  ref={element => (searchInput = element)}
                  value={query()}
                  onInput={event => setQuery(event.currentTarget.value)}
                  placeholder={props.searchPlaceholder ?? 'Search...'}
                  class={searchInputClass}
                />
              </div>
            </div>
            <div role="listbox" aria-busy={props.loading ? 'true' : 'false'} class={listViewport}>
              <Show when={props.loading}>
                <div
                  role="status"
                  class="px-3 py-5 text-center text-[12px] text-(--fui-text-subtle)"
                >
                  {props.loadingLabel ?? 'Loading...'}
                </div>
              </Show>
              <Show when={!props.loading}>
                <For each={filtered()}>
                  {option => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected() === option.value ? 'true' : 'false'}
                      disabled={option.disabled}
                      onClick={() => choose(option)}
                      class={`${optionClass} ${selected() === option.value ? 'bg-(--fui-surface-selected)' : ''} disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      {props.renderOption
                        ? props.renderOption(option, selected() === option.value)
                        : option.label}
                    </button>
                  )}
                </For>
              </Show>
              <Show when={!props.loading && !filtered().length}>
                <div class="px-3 py-5 text-center text-[12px] text-(--fui-text-subtle)">
                  {props.emptyLabel ?? 'No matching options'}
                </div>
              </Show>
            </div>
          </div>
        </Portal>
      </Show>
    </div>
  )
}
