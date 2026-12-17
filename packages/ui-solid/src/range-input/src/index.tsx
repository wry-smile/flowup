import { rangeField, rangeOutput } from '../../browser/input-styles'
import { createValue } from '../../shared/value'
import { Show } from 'solid-js'

import type { RangeInputProps } from './types'

export function RangeInput(props: RangeInputProps) {
  const [value, change] = createValue(props, props.min ?? 0)

  return (
    <div class="flex w-full min-w-0 items-center gap-3">
      <input
        id={props.id}
        type="range"
        min={props.min ?? 0}
        max={props.max ?? 100}
        step={props.step ?? 1}
        value={value()}
        disabled={props.disabled}
        onInput={event => change(Number(event.currentTarget.value))}
        class={rangeField}
      />
      <Show when={props.showValue !== false}>
        <output class={rangeOutput}>
          {value()}
          {props.unit ? ` ${props.unit}` : ''}
        </output>
      </Show>
    </div>
  )
}
