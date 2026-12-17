import {
  numberWrapper,
  numberField,
  numberClear,
  stepUpButton,
  stepDownButton,
} from '../browser/number-styles'
import { Icon } from '../icons'
import { useRef } from 'react'
import { normalizeNumber, type InputNumberProps } from '../core/number'
import { useValue } from '../shared/value'
export function InputNumber(props: InputNumberProps) {
  const [value, change] = useValue<number | null>(props, null)
  const ref = useRef<HTMLInputElement>(null)
  function step(direction: number) {
    const input = ref.current!
    if (direction > 0) input.stepUp()
    else input.stepDown()
    const next = normalizeNumber(input.valueAsNumber, props.precision)
    input.value = String(value ?? '')
    change(next)
  }
  return (
    <div className="w-full">
      <div data-fui-status={props.status} className={numberWrapper}>
        <input
          ref={ref}
          id={props.id}
          type="number"
          value={value ?? ''}
          placeholder={props.placeholder}
          min={props.min}
          max={props.max}
          step={props.step ?? 10 ** -(props.precision ?? 0)}
          disabled={props.disabled}
          onChange={event => {
            const value = event.currentTarget.valueAsNumber
            change(normalizeNumber(value, props.precision))
          }}
          className={numberField}
          style={{
            border: '0',
            borderRadius: '0',
            boxShadow: 'none',
            outline: 'none',
            background: 'transparent',
          }}
        />
        {props.clearable && value !== null && !props.disabled && (
          <button
            type="button"
            aria-label={props.clearLabel ?? 'Clear value'}
            onClick={() => {
              change(null)
              props.onClear?.()
            }}
            className={numberClear}
          >
            <Icon name="close" className="size-3.5" />
          </button>
        )}
        <div className="flex w-[26px] shrink-0 flex-col border-l border-(--fui-border-soft)">
          <button
            type="button"
            aria-label={props.increaseLabel ?? 'Increase value'}
            disabled={props.disabled}
            onClick={() => step(1)}
            className={stepUpButton}
          >
            <Icon name="caret-up" className="size-2.5" />
          </button>
          <button
            type="button"
            aria-label={props.decreaseLabel ?? 'Decrease value'}
            disabled={props.disabled}
            onClick={() => step(-1)}
            className={stepDownButton}
          >
            <Icon name="caret-down" className="size-2.5" />
          </button>
        </div>
      </div>
      {props.unit && <div className="mt-1 text-[12px] text-(--fui-text-subtle)">{props.unit}</div>}
    </div>
  )
}
