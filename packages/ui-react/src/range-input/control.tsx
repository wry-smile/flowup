import { rangeField, rangeOutput } from '../browser/input-styles'
import type { RangeInputProps } from '../core/range-input'
import { useValue } from '../shared/value'
export function RangeInput(props: RangeInputProps) {
  const [value, change] = useValue(props, props.min ?? 0)
  return (
    <div className="flex w-full min-w-0 items-center gap-3">
      <input
        id={props.id}
        type="range"
        min={props.min ?? 0}
        max={props.max ?? 100}
        step={props.step ?? 1}
        value={value}
        disabled={props.disabled}
        onChange={event => change(Number(event.currentTarget.value))}
        className={rangeField}
      />
      {props.showValue !== false && (
        <output className={rangeOutput}>
          {value}
          {props.unit ? ` ${props.unit}` : ''}
        </output>
      )}
    </div>
  )
}
