import { radioMark } from '../../browser/choice-styles'
import { createValue } from '../../shared/value'
import { For } from 'solid-js'

import type { OptionValue } from '../../core/option'
import type { RadioGroupProps } from './types'

export function RadioGroup(props: RadioGroupProps) {
  const [selected, change] = createValue<OptionValue | null>(props, null)
  return (
    <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
      <For each={props.options}>
        {option => {
          const value = () => option.value ?? option.label
          const checked = () => selected() === value()
          return (
            <label
              class={`flex items-center text-[13px] ${option.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
            >
              <input
                name={props.name}
                type="radio"
                value={String(value())}
                checked={checked()}
                disabled={props.disabled || option.disabled}
                onChange={() => {
                  change(value())
                }}
                class="peer sr-only"
              />
              <span
                data-fui-control="radio"
                data-fui-status={option.disabled ? undefined : props.status}
                class={radioMark}
              >
                <span
                  class={`size-[8px] rounded-full bg-(--fui-text-muted) ${checked() && !option.disabled ? '' : 'hidden'}`}
                />
              </span>
              {option.label}
            </label>
          )
        }}
      </For>
    </div>
  )
}
