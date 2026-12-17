export type ControlStatus = 'warning' | 'error'

export interface ValueProps<T> {
  value?: T
  defaultValue?: T
  onChange?: (value: T) => void
}

export interface CheckedProps {
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
}

export interface CheckboxProps extends CheckedProps {
  label: string
  disabled?: boolean
  status?: ControlStatus
}
export type SwitchProps = CheckboxProps
export interface RadioProps extends CheckboxProps {
  name: string
}

export function resolveValue<T>(
  controlled: boolean,
  external: T | undefined,
  local: T,
  empty: T,
): T {
  return controlled ? (external ?? empty) : local
}
