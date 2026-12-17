import { triggerClass, popupClass, optionClass, clearSelection } from '../../browser/select-styles'
import { createPopup } from '../../shared/popup'
import { createValue } from '../../shared/value'
import { For, Show, createSignal } from 'solid-js'
import { Portal } from '@solidjs/web'

import type { SelectOption, SelectProps } from './types'

import { Icon } from '../../icons'

export function Select<O extends SelectOption>(props: SelectProps<O>) {
  const [open, setOpen] = createSignal(false)
  let container!: HTMLDivElement

  const [selected, change] = createValue<O['value'] | null>(props, null)
  const selectedOption = () => props.options.find(option => option.value === selected())
  const selectedLabel = () => selectedOption()?.label ?? props.placeholder ?? ''
  const hasValue = () => selectedOption() !== undefined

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

  function choose(option: O) {
    if (props.disabled || option.disabled) return
    change(option.value)
    props.onSelect?.(option)
    setOpen(false)
  }

  function clear(event: MouseEvent) {
    event.stopPropagation()
    change(null)
    props.onClear?.()
    setOpen(false)
  }

  return (
    <div
      ref={element => (container = element)}
      id={props.id}
      class="group relative w-full max-w-full min-w-0"
    >
      <button
        type="button"
        onKeyDown={navigate}
        aria-haspopup="listbox"
        aria-label={selectedLabel()}
        title={selectedLabel()}
        data-fui-status={props.status}
        aria-expanded={open() ? 'true' : 'false'}
        aria-busy={props.loading ? 'true' : 'false'}
        disabled={props.disabled}
        onClick={() => {
          if (open()) {
            setOpen(false)
            return
          }
          setOpen(true)
        }}
        class={`${triggerClass} disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span
          class={`min-w-0 flex-1 truncate text-left ${hasValue() ? '' : 'text-(--fui-text-subtle)'}`}
        >
          {selectedOption() && props.renderValue
            ? props.renderValue(selectedOption()!)
            : selectedLabel()}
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
          <div
            ref={element => setPopupElement(element)}
            onKeyDown={navigate}
            role="listbox"
            aria-busy={props.loading ? 'true' : 'false'}
            class={`${popupClass} py-1`}
          >
            <Show when={props.loading}>
              <div role="status" class="px-3 py-5 text-center text-[12px] text-(--fui-text-subtle)">
                {props.loadingLabel ?? 'Loading...'}
              </div>
            </Show>
            <Show when={!props.loading}>
              <For
                each={props.options}
                fallback={
                  <div
                    role="option"
                    aria-disabled="true"
                    class="flex min-h-12 items-center justify-center px-3 text-center text-[12px] text-(--fui-text-subtle)"
                  >
                    {props.emptyLabel ?? 'No options'}
                  </div>
                }
              >
                {option => (
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected() === option.value ? 'true' : 'false'}
                    onClick={() => choose(option)}
                    disabled={option.disabled}
                    class={`${optionClass} ${selected() === option.value ? 'bg-(--fui-surface-selected)' : ''} disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    <span class="min-w-0 flex-1 truncate">
                      {props.renderOption
                        ? props.renderOption(option, selected() === option.value)
                        : option.label}
                    </span>
                  </button>
                )}
              </For>
            </Show>
          </div>
        </Portal>
      </Show>
    </div>
  )
}
