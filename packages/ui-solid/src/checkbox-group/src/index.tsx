import { checkboxMark } from '../../browser/choice-styles'
import { toggleValue as toggleSelection } from '../../core/option'
import { createValue } from '../../shared/value'
import { For, Show } from 'solid-js'

import type { OptionValue } from '../../core/option'
import type { CheckboxGroupProps } from './types'
import { Icon } from '../../icons'

export function CheckboxGroup(props: CheckboxGroupProps) {
  const [selected, change] = createValue<OptionValue[]>(props, [])
  function toggle(value: OptionValue) {
    change(toggleSelection(selected(), value))
  }

  return (
    <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
      <For each={props.options}>
        {option => {
          const value = () => option.value ?? option.label
          const checked = () => selected().includes(value())
          return (
            <label
              class={`flex items-center text-[13px] ${option.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
            >
              <input
                type="checkbox"
                checked={checked()}
                disabled={props.disabled || option.disabled}
                onChange={() => toggle(value())}
                class="peer sr-only"
              />
              <span
                data-fui-control="checkbox"
                data-fui-status={option.disabled ? undefined : props.status}
                class={checkboxMark}
              >
                <Show when={checked()}>
                  <Icon name="check" class="size-[11px] text-white" />
                </Show>
              </span>
              {option.label}
            </label>
          )
        }}
      </For>
    </div>
  )
}
