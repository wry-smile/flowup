import {
  popupClass,
  searchBox,
  searchInputClass,
  multiTrigger,
  multiTag,
  removeTag,
  clearTags,
  multiSummary,
  listViewport,
} from '../../browser/select-styles'
import { filterOptions, toggleValue as toggleSelection } from '../../core/option'
import { createPopup } from '../../shared/popup'
import { createValue } from '../../shared/value'
import { For, Show, createSignal } from 'solid-js'
import { Portal } from '@solidjs/web'

import type { SelectOption } from '../../core/option'
import type { MultiSelectProps } from './types'

import { Icon } from '../../icons'

export function MultiSelect<O extends SelectOption>(props: MultiSelectProps<O>) {
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal('')
  let searchInput!: HTMLInputElement
  let container!: HTMLDivElement

  const [selected, change] = createValue<O['value'][]>(props, [])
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

  function update(next: O['value'][]) {
    if (props.disabled) return
    change(next)
    if (!next.length) props.onClear?.()
  }

  function toggleValue(value: O['value']) {
    update(toggleSelection(selected(), value))
  }

  function togglePopup() {
    if (props.disabled) return
    const willOpen = !open()
    setOpen(willOpen)
    if (willOpen) queueMicrotask(() => searchInput?.focus())
  }

  return (
    <div ref={element => (container = element)} id={props.id} class="relative w-full">
      <div
        role="combobox"
        aria-disabled={props.disabled ? 'true' : 'false'}
        data-fui-status={props.status}
        tabindex={props.disabled ? -1 : 0}
        aria-haspopup="listbox"
        aria-expanded={open() ? 'true' : 'false'}
        aria-controls={props.id ? `${props.id}-popup` : undefined}
        onClick={togglePopup}
        onKeyDown={event => {
          if (props.disabled || event.target !== event.currentTarget) return
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            togglePopup()
          } else navigate(event)
        }}
        class={multiTrigger}
      >
        <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          <Show when={selected().length === 0}>
            <span class="px-1 text-[14px] text-(--fui-text-subtle)">
              {props.placeholder ?? 'Select...'}
            </span>
          </Show>
          <For each={selected()}>
            {value => {
              const option = () => props.options.find(item => item.value === value)
              return (
                <span class={multiTag}>
                  <span>{String(option()?.label ?? value)}</span>
                  <button
                    type="button"
                    disabled={props.disabled}
                    aria-label={`Remove ${String(option()?.label ?? value)}`}
                    onClick={event => {
                      event.stopPropagation()
                      toggleValue(value)
                    }}
                    class={removeTag}
                  >
                    <Icon name="close" class="size-3" />
                  </button>
                </span>
              )
            }}
          </For>
        </div>
        <Show when={props.clearable && !props.disabled && selected().length > 0}>
          <button
            type="button"
            aria-label={props.clearLabel ?? 'Clear selection'}
            onClick={event => {
              event.stopPropagation()
              update([])
            }}
            class={clearTags}
          >
            <Icon name="close" class="size-3.5" />
          </button>
        </Show>
        <Icon name="chevron-down" class="ml-1 size-4 shrink-0 text-(--fui-interactive)" />
      </div>
      <Show when={open() && portalHost()}>
        <Portal mount={portalHost()!}>
          <div
            ref={element => setPopupElement(element)}
            onKeyDown={navigate}
            id={props.id ? `${props.id}-popup` : undefined}
            class={popupClass}
          >
            <div class="border-b border-(--fui-border-soft) p-1.5">
              <div class={searchBox}>
                <Icon name="search" class="mr-1.5 size-3.5 text-(--fui-text-subtle)" />
                <input
                  ref={element => (searchInput = element)}
                  value={query()}
                  onInput={event => setQuery(event.currentTarget.value)}
                  placeholder={props.searchPlaceholder ?? 'Search...'}
                  class={searchInputClass}
                />
              </div>
            </div>
            <div class={multiSummary}>
              <span class="text-(--fui-interactive)">
                {props.selectedCountText?.(selected().length) ?? `${selected().length} selected`}
              </span>
              <button
                type="button"
                onClick={() => update([])}
                class="text-(--fui-text-muted) hover:text-(--fui-accent)"
              >
                {props.clearLabel ?? 'Clear'}
              </button>
            </div>
            <div role="listbox" aria-multiselectable="true" class={listViewport}>
              <For each={filtered()}>
                {option => {
                  const checked = () => selected().includes(option.value)
                  return (
                    <button
                      type="button"
                      role="option"
                      aria-selected={checked() ? 'true' : 'false'}
                      disabled={option.disabled}
                      onClick={() => toggleValue(option.value)}
                      class={`flex h-(--fui-button-height) w-full items-center px-2.5 text-left hover:bg-(--fui-surface-muted) ${checked() ? 'bg-(--fui-surface-muted)' : ''} disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <span
                        class={`mr-2 flex size-[15px] shrink-0 items-center justify-center rounded-[2px] border ${checked() ? 'border-(--fui-interactive) bg-(--fui-interactive)' : 'border-(--fui-text-disabled) bg-(--fui-surface)'}`}
                      >
                        <Icon
                          name="check"
                          class={`size-[11px] text-white ${checked() ? '' : 'hidden'}`}
                        />
                      </span>
                      <span class="text-[13px]">
                        {props.renderOption ? props.renderOption(option, checked()) : option.label}
                      </span>
                    </button>
                  )
                }}
              </For>
              <Show when={!filtered().length}>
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
