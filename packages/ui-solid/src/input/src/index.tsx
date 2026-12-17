import { textField, clearText } from '../../browser/input-styles'
import { createValue } from '../../shared/value'
import type { TextInputProps } from './types'
import { Icon } from '../../icons'

export function TextInput(props: TextInputProps) {
  const [value, change] = createValue(props, '')
  let input!: HTMLInputElement
  function clear() {
    if (props.disabled) return
    input.value = ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
    props.onClear?.()
  }

  return (
    <div class={`group relative w-full max-w-full min-w-0 ${props.class ?? ''}`}>
      <input
        ref={element => (input = element)}
        id={props.id}
        data-fui-status={props.status}
        type="text"
        value={value()}
        placeholder={props.placeholder}
        disabled={props.disabled}
        onInput={event => {
          change(event.currentTarget.value)
          props.onInput?.(event)
        }}
        class={textField}
      />
      {props.clearable && value() !== '' && !props.disabled && (
        <button
          type="button"
          aria-label={props.clearLabel ?? 'Clear value'}
          onClick={clear}
          class={clearText}
        >
          <Icon name="close" class="size-3.5" />
        </button>
      )}
      {props.description && (
        <p class="mt-1 mb-0 text-[12px] text-(--fui-text-subtle)">{props.description}</p>
      )}
    </div>
  )
}
