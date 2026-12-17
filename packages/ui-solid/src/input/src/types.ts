import type { TextInputProps as BaseTextProps } from '../../core/text'
import type { JSX } from '@solidjs/web'
export interface TextInputProps extends BaseTextProps {
  class?: string
  onInput?: JSX.EventHandler<HTMLInputElement, InputEvent>
}
