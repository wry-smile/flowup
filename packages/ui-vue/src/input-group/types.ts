import type { ValueProps, ControlStatus } from '../core/control'
export interface InputGroupProps extends ValueProps<string> {
  prefix?: string
  suffix?: string
  status?: ControlStatus
}
