import type { DateTimePickerProps as DateProps } from '../../core/date'
export type { DateTimeMode, DateTimeRangeValue, DateTimeValue } from '../../core/date'
export interface DateTimePickerProps extends DateProps {
  mountTo?: HTMLElement | string
}
