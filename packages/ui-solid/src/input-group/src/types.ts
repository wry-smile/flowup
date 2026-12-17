import type { ControlStatus, ValueProps } from '../../core/control'
import type { JSX } from '@solidjs/web'
export type InputGroupProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  'prefix' | 'value' | 'defaultValue' | 'onChange' | 'onInput'
> &
  ValueProps<string> & {
    onInput?: JSX.EventHandler<HTMLInputElement, InputEvent>
    prefix?: JSX.Element
    suffix?: JSX.Element
    status?: ControlStatus
  }
