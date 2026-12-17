import { switchTrack } from '../../browser/choice-styles'
import { createChecked } from '../../shared/value'

import type { SwitchProps } from './types'

export function Switch(props: SwitchProps) {
  const [checked, change] = createChecked(props)
  return (
    <label
      class={`flex w-fit items-center ${props.disabled ? 'cursor-not-allowed text-(--fui-text-disabled)' : 'cursor-pointer'}`}
    >
      <input
        type="checkbox"
        checked={checked()}
        disabled={props.disabled}
        onChange={event => change(event.currentTarget.checked)}
        class="peer sr-only"
      />
      <span
        data-fui-control="switch"
        data-fui-status={props.disabled ? undefined : props.status}
        class={switchTrack(props.disabled)}
      />
      <span class="ml-2 text-[13px]">{props.label}</span>
    </label>
  )
}
