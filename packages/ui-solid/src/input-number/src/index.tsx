import {
  numberWrapper,
  numberField,
  numberClear,
  stepUpButton,
  stepDownButton,
} from '../../browser/number-styles'
import { normalizeNumber } from '../../core/number'
import { createValue } from '../../shared/value'

import type { InputNumberProps } from './types'
import { Icon } from '../../icons'

export function InputNumber(props: InputNumberProps) {
  const [current, change] = createValue<number | null>(props, null)
  let input!: HTMLInputElement
  const stepValue = () => props.step ?? (props.precision === undefined ? 1 : 10 ** -props.precision)
  function step(direction: 1 | -1) {
    if (direction > 0) input.stepUp()
    else input.stepDown()
    const value = normalizeNumber(input.valueAsNumber, props.precision)
    input.value = value === null ? '' : String(value)
    change(value)
  }

  function clear() {
    input.value = ''
    change(null)
    props.onClear?.()
  }

  return (
    <div class="w-full">
      <div data-fui-status={props.status} class={numberWrapper}>
        <input
          ref={element => (input = element)}
          id={props.id}
          type="number"
          value={current() ?? ''}
          placeholder={props.placeholder}
          min={props.min}
          max={props.max}
          step={stepValue()}
          disabled={props.disabled}
          onInput={event => {
            const value = event.currentTarget.valueAsNumber
            change(normalizeNumber(value, props.precision))
          }}
          class={numberField}
          style={{
            border: '0',
            'border-radius': '0',
            'box-shadow': 'none',
            outline: 'none',
            background: 'transparent',
          }}
        />
        {props.clearable && current() !== null && !props.disabled && (
          <button
            type="button"
            aria-label={props.clearLabel ?? 'Clear value'}
            onClick={clear}
            class={numberClear}
          >
            <Icon name="close" class="size-3.5" />
          </button>
        )}
        <div class="flex w-[26px] shrink-0 flex-col border-l border-(--fui-border-soft)">
          <button
            type="button"
            aria-label={props.increaseLabel ?? 'Increase value'}
            disabled={props.disabled}
            onClick={() => step(1)}
            class={stepUpButton}
          >
            <Icon name="caret-up" class="size-2.5" />
          </button>
          <button
            type="button"
            aria-label={props.decreaseLabel ?? 'Decrease value'}
            disabled={props.disabled}
            onClick={() => step(-1)}
            class={stepDownButton}
          >
            <Icon name="caret-down" class="size-2.5" />
          </button>
        </div>
      </div>
      {props.unit && <div class="mt-1 text-[12px] text-(--fui-text-subtle)">{props.unit}</div>}
    </div>
  )
}
