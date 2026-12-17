import { checkboxMark } from '../../browser/choice-styles'
import { Show } from 'solid-js'
import { createChecked } from '../../shared/value'

import type { CheckboxProps } from './types'
import { Icon } from '../../icons'

export function Checkbox(props: CheckboxProps) {
  const [checked, change] = createChecked(props)
  return (
    <label
      class={`flex min-h-[28px] w-fit items-center text-[13px] ${props.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
    >
      <input
        type="checkbox"
        checked={checked()}
        disabled={props.disabled}
        onChange={event => change(event.currentTarget.checked)}
        class="peer sr-only"
      />
      <span
        data-fui-control="checkbox"
        data-fui-status={props.disabled ? undefined : props.status}
        class={checkboxMark}
      >
        <Show when={checked()}>
          <Icon name="check" class="size-[11px] text-white" />
        </Show>
      </span>
      {props.label}
    </label>
  )
}
