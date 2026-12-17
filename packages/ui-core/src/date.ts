import type { ControlStatus, ValueProps } from './control'
export type DateTimeMode =
  | 'date'
  | 'time'
  | 'datetime'
  | 'date-range'
  | 'datetime-range'
  | 'time-range'

export interface DateTimeRangeValue {
  start: string
  end: string
}

export type DateTimeValue = string | DateTimeRangeValue

export function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function dateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function asRange(value: DateTimeValue | undefined | null): DateTimeRangeValue {
  return typeof value === 'object' && value !== null ? value : { start: '', end: '' }
}

export function datePart(value: string): string {
  return value.slice(0, 10)
}

export function timePart(value: string): string {
  const time = value.includes('T')
    ? value.slice(value.indexOf('T') + 1)
    : value.includes(' ')
      ? value.slice(11)
      : /^\d{2}:\d{2}/.test(value)
        ? value
        : ''
  return time ? (time.length === 5 ? `${time}:00` : time) : '00:00:00'
}

export function combine(date: string, time: string): string {
  return date ? `${date} ${time.length === 5 ? `${time}:00` : time}` : ''
}

export function parseDate(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return undefined
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
}

export function monthLabel(year: number, month: number): string {
  return new Date(year, month).toLocaleDateString('zh-CN', { month: 'long', year: 'numeric' })
}

export interface DateTimePickerProps extends ValueProps<DateTimeValue | null> {
  id?: string
  mode?: DateTimeMode
  min?: string
  max?: string
  step?: number
  disabled?: boolean
  placeholder?: string
  startLabel?: string
  endLabel?: string
  emptyRangeLabel?: string
  status?: ControlStatus
}
