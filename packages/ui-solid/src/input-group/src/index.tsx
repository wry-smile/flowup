import { groupPrefix, groupSuffix, groupField } from '../../browser/input-styles'
import { omit } from 'solid-js'
import { createValue } from '../../shared/value'
import type { InputGroupProps } from './types'
export function InputGroup(props: InputGroupProps) {
  const inputProps = omit(
    props,
    'prefix',
    'suffix',
    'class',
    'status',
    'value',
    'defaultValue',
    'onChange',
    'onInput',
  )
  const [value, change] = createValue(props, '')
  return (
    <div class={`flex ${props.class ?? ''}`}>
      {props.prefix != null && <span class={groupPrefix}>{props.prefix}</span>}
      <input
        {...inputProps}
        value={value()}
        onInput={event => {
          change(event.currentTarget.value)
          props.onInput?.(event)
        }}
        data-fui-status={props.status}
        class={groupField(props.status, props.prefix != null)}
      />
      {props.suffix != null && <span class={groupSuffix}>{props.suffix}</span>}
    </div>
  )
}
