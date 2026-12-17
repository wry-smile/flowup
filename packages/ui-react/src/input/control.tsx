import { textField, clearText } from '../browser/input-styles'
import { Icon } from '../icons'
import type { TextInputProps as Base } from '../core/text'
import type { InputEventHandler } from 'react'
import { useValue } from '../shared/value'
export interface TextInputProps extends Base {
  className?: string
  onInput?: InputEventHandler<HTMLInputElement>
}
export function TextInput(props: TextInputProps) {
  const [value, change] = useValue(props, '')
  return (
    <div className={`group relative w-full max-w-full min-w-0 ${props.className ?? ''}`}>
      <input
        id={props.id}
        data-fui-status={props.status}
        type="text"
        value={value}
        placeholder={props.placeholder}
        disabled={props.disabled}
        onInput={props.onInput}
        onChange={event => {
          change(event.currentTarget.value)
        }}
        className={textField}
      />
      {props.clearable && value !== '' && !props.disabled && (
        <button
          type="button"
          aria-label={props.clearLabel ?? 'Clear value'}
          onClick={() => {
            change('')
            props.onClear?.()
          }}
          className={clearText}
        >
          <Icon name="close" className="size-3.5" />
        </button>
      )}
      {props.description && (
        <p className="mt-1 mb-0 text-[12px] text-(--fui-text-subtle)">{props.description}</p>
      )}
    </div>
  )
}
