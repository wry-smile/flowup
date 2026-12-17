import type { DateTimeValue } from '../../ui-core/src/date'
import type { TypedInputType, TypedInputValue } from '../../ui-core/src/typed-input'
import type { OptionValue } from '../../ui-core/src/option'

export const defaults = {
  name: 'HTTP Request',
  timeout: 10000 as number | null,
  method: 'GET' as string | null,
  typedValue: false as OptionValue | null,
  typedChecks: [true, 3] as OptionValue[],
  typedRadio: 'auto' as OptionValue | null,
  source: null as string | null,
  asyncSource: null as string | null,
  outputs: [] as string[],
  treeValue: 'timeout' as OptionValue | null,
  trigger: 'Manual' as OptionValue | null,
  cache: true,
  enabledOutputs: ['payload', 'headers'] as OptionValue[],
  defaultOutput: true,
  responseMode: 'Automatic' as OptionValue | null,
  retry: true,
  followRedirects: false,
  mappings: [
    { property: 'temperature', payloadKey: 'temperature' },
    { property: 'enabled', payloadKey: 'status.enabled' },
  ],
  typedInputType: 'str' as TypedInputType,
  typedInputValue: 'payload' as TypedInputValue,
  code: 'return msg.payload;',
  runDate: '2026-10-19' as DateTimeValue | null,
  runTime: '09:30:15',
  runAt: '2026-10-19 09:30:15',
  dateRange: { start: '2026-10-01', end: '2026-10-19' } as DateTimeValue | null,
  scheduleRange: {
    start: '2026-10-01 09:00:00',
    end: '2026-10-19 17:30:00',
  } as DateTimeValue | null,
  threshold: 65,
  expression: 'return msg.payload;',
  property: 'payload',
}
export type Settings = typeof defaults
