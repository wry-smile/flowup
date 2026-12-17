import { radioMark } from '../browser/choice-styles'
import { useChecked } from '../shared/value'

import type { RadioProps } from '../core/control'

export function Radio(props: RadioProps) {
  const [checked, change] = useChecked(props)
  return (
    <label
      className={`flex w-fit items-center text-[13px] ${props.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
    >
      <input
        name={props.name}
        type="radio"
        checked={checked}
        disabled={props.disabled}
        onChange={event => change(event.currentTarget.checked)}
        className="peer sr-only"
      />
      <span
        data-fui-control="radio"
        data-fui-status={props.disabled ? undefined : props.status}
        className={radioMark}
      >
        <span
          className={`size-[8px] rounded-full bg-(--fui-text-muted) ${checked && !props.disabled ? '' : 'hidden'}`}
        />
      </span>
      {props.label}
    </label>
  )
}
