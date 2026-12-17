import type { ControlStatus } from './control'
export type TypedInputType =
  | 'str'
  | 'num'
  | 'bool'
  | 'json'
  | 'bin'
  | 'date'
  | 'jsonata'
  | 'msg'
  | 'flow'
  | 'global'
  | 'env'
export type TypedInputValue = string | number | boolean | null

export const typeOptions: {
  value: TypedInputType
  label: string
  icon?: string
  prefix?: string
}[] = [
  { value: 'str', label: 'string', icon: 'az' },
  { value: 'num', label: 'number', icon: '09' },
  { value: 'bool', label: 'boolean', icon: 'bool' },
  { value: 'json', label: 'JSON', icon: 'json' },
  { value: 'bin', label: 'buffer', icon: 'bin' },
  { value: 'date', label: 'timestamp', icon: 'fa fa-clock-o' },
  { value: 'jsonata', label: 'expression', icon: 'expr' },
  { value: 'msg', label: 'msg.', prefix: 'msg.' },
  { value: 'flow', label: 'flow.', prefix: 'flow.' },
  { value: 'global', label: 'global.', prefix: 'global.' },
  { value: 'env', label: 'env variable', icon: 'env' },
]

export function formatJson(value: string, space?: number): string {
  try {
    return JSON.stringify(JSON.parse(value), null, space) ?? value
  } catch {
    return value
  }
}

export function convertValue(value: TypedInputValue, type: 'num'): number | null
export function convertValue(value: TypedInputValue, type: 'bool'): boolean
export function convertValue(value: TypedInputValue, type: TypedInputType): TypedInputValue
export function convertValue(value: TypedInputValue, type: TypedInputType): TypedInputValue {
  if (type === 'date') return ''
  if (type === 'num') {
    if (value === null || String(value).trim() === '') return null
    const number = Number(value)
    return Number.isFinite(number) ? number : null
  }
  if (type === 'bool') return value === true || value === 'true' || value === 1
  return String(value ?? '')
}

export interface TypedInputProps {
  id?: string
  value?: TypedInputValue
  defaultValue?: TypedInputValue
  defaultType?: TypedInputType
  type?: TypedInputType
  types?: TypedInputType[]
  placeholder?: string
  disabled?: boolean
  status?: ControlStatus
  onChange?: (value: TypedInputValue, type: TypedInputType) => void
}
