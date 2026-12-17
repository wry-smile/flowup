import {
  triggerClass,
  popupClass,
  optionClass,
  clearSelection,
  searchBox,
  searchInputClass,
  listViewport,
} from '../../browser/select-styles'
import { createPopup } from '../../shared/popup'
import { createValue } from '../../shared/value'
import { For, Show, createSignal, onCleanup } from 'solid-js'
import { Portal } from '@solidjs/web'

import type { SelectOption } from '../../core/option'
import type { AsyncSearchSelectProps } from './types'

import { Icon } from '../../icons'

export function AsyncSearchSelect<O extends SelectOption>(props: AsyncSearchSelectProps<O>) {
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal('')
  const [options, setOptions] = createSignal<readonly O[]>([])
  const [loading, setLoading] = createSignal(false)
  const [failed, setFailed] = createSignal(false)
  let searchInput!: HTMLInputElement
  let container!: HTMLDivElement

  let timer: ReturnType<typeof setTimeout> | undefined
  let activeController: AbortController | undefined
  let requestId = 0

  const [selected, change] = createValue<O['value'] | null>(props, null)
  const hasValue = () => selected() !== null
  const [lastChoice, setLastChoice] = createSignal<{ option: O }>()
  const selectedOption = () =>
    options().find(option => option.value === selected()) ??
    (lastChoice()?.option.value === selected() ? lastChoice()?.option : undefined)
  const selectedLabel = () =>
    hasValue() ? (selectedOption()?.label ?? props.valueLabel) : undefined

  async function requestOptions(search: string) {
    activeController?.abort()
    const controller = new AbortController()
    activeController = controller
    const currentRequest = ++requestId
    setLoading(true)
    setFailed(false)

    try {
      const result = await props.loadOptions(search, controller.signal)
      if (!controller.signal.aborted && currentRequest === requestId) setOptions(result)
    } catch {
      if (!controller.signal.aborted && currentRequest === requestId) {
        setOptions([])
        setFailed(true)
      }
    } finally {
      if (!controller.signal.aborted && currentRequest === requestId) setLoading(false)
    }
  }

  function scheduleRequest(search: string, immediate = false) {
    if (timer) clearTimeout(timer)
    if (immediate) {
      void requestOptions(search)
      return
    }
    activeController?.abort()
    activeController = undefined
    requestId += 1
    setLoading(true)
    setFailed(false)
    timer = setTimeout(() => void requestOptions(search), Math.max(0, props.debounceMs ?? 250))
  }

  function cancelRequest() {
    if (timer) clearTimeout(timer)
    timer = undefined
    requestId += 1
    activeController?.abort()
    activeController = undefined
    setLoading(false)
  }

  function close() {
    setOpen(false)
    cancelRequest()
  }

  function toggle() {
    if (open()) {
      close()
      return
    }
    setOpen(true)
    setQuery('')
    scheduleRequest('', true)
    queueMicrotask(() => searchInput?.focus())
  }

  function choose(option: O) {
    if (props.disabled || option.disabled) return
    setLastChoice({ option })
    change(option.value)
    props.onSelect?.(option)
    close()
  }

  function clear(event: MouseEvent) {
    event.stopPropagation()
    setLastChoice(undefined)
    change(null)
    props.onClear?.()
    close()
  }

  const {
    host: portalHost,
    setElement: setPopupElement,
    navigate,
  } = createPopup(open, () => container, close, props)

  onCleanup(() => {
    if (timer) clearTimeout(timer)
    activeController?.abort()
  })

  return (
    <div ref={element => (container = element)} id={props.id} class="group relative w-full">
      <button
        type="button"
        onKeyDown={navigate}
        aria-haspopup="listbox"
        data-fui-status={props.status}
        aria-expanded={open() ? 'true' : 'false'}
        aria-busy={loading() ? 'true' : 'false'}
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
          when={loading()}
          fallback={<Icon name="chevron-down" class="size-4 shrink-0 text-(--fui-interactive)" />}
        >
          <Icon name="spinner" class="size-4 shrink-0 animate-spin text-(--fui-interactive)" />
        </Show>
      </button>
      <Show when={props.clearable && hasValue() && !props.disabled}>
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
                  onInput={event => {
                    const nextQuery = event.currentTarget.value
                    setQuery(nextQuery)
                    scheduleRequest(nextQuery)
                  }}
                  onKeyDown={event => {
                    if (event.key === 'Escape') close()
                    if (event.key === 'Enter' && !loading()) {
                      const firstEnabled = options().find(option => !option.disabled)
                      if (firstEnabled) choose(firstEnabled)
                    }
                  }}
                  placeholder={props.searchPlaceholder ?? 'Search...'}
                  aria-label={props.searchPlaceholder ?? 'Search options'}
                  class={searchInputClass}
                />
              </div>
            </div>
            <div role="listbox" aria-busy={loading() ? 'true' : 'false'} class={listViewport}>
              <Show when={loading()}>
                <div
                  role="status"
                  class="px-3 py-5 text-center text-[12px] text-(--fui-text-subtle)"
                >
                  {props.loadingLabel ?? 'Loading...'}
                </div>
              </Show>
              <Show when={failed()}>
                <div class="px-3 py-4 text-center">
                  <p role="alert" class="mb-2 text-[12px] text-(--fui-danger)">
                    {props.errorLabel ?? 'Could not load options'}
                  </p>
                  <button
                    type="button"
                    onClick={() => scheduleRequest(query(), true)}
                    class="rounded-[2px] border border-(--fui-border) px-2.5 py-1 text-[12px] hover:bg-(--fui-surface-muted)"
                  >
                    {props.retryLabel ?? 'Try again'}
                  </button>
                </div>
              </Show>
              <Show when={!loading() && !failed() && options().length > 0}>
                <For each={options()}>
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
              <Show when={!loading() && !failed() && options().length === 0}>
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
