import type { ControlStatus } from '../../core/control'
export interface CodeEditorProps {
  id?: string
  value?: string
  defaultValue?: string
  language?: string
  mode?: string
  height?: number
  minHeight?: number
  options?: Record<string, unknown>
  disabled?: boolean
  readOnly?: boolean
  status?: ControlStatus
  onChange?: (value: string) => void
}
