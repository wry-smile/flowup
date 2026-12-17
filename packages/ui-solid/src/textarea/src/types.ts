import type { ValueProps, ControlStatus } from '../../core/control'
import type { JSX } from '@solidjs/web'
export interface TextareaProps
  extends
    Omit<
      JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
      'value' | 'defaultValue' | 'onChange' | 'onInput'
    >,
    ValueProps<string> {
  onInput?: JSX.EventHandler<HTMLTextAreaElement, InputEvent>
  description?: string
  status?: ControlStatus
  onClear?: () => void
  clearable?: boolean
  clearLabel?: string
}
