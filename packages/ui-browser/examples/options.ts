import type { TreeOption } from '../../ui-core/src/tree'
export const methods = [
  { value: 'GET', label: 'GET' },
  { value: 'POST', label: 'POST' },
  { value: 'PUT', label: 'PUT' },
  { value: 'DELETE', label: 'DELETE' },
]

export const typedOptions = [
  { value: false, label: 'Disabled (false)' },
  { value: 3, label: 'Retry 3 times (number)' },
  { value: 'auto', label: 'Automatic (string)' },
]
export const typedChoiceOptions = [
  { value: true, label: 'Enabled (true)' },
  { value: 3, label: 'Three (number)' },
  { value: 'auto', label: 'Automatic (string)' },
]
export const dataSources = [
  'HTTP Request',
  'MQTT Broker',
  'WebSocket',
  'InfluxDB',
  'PostgreSQL',
  'Redis',
].map(value => ({ value, label: value }))
export const asyncDataSources = [
  ...dataSources,
  { value: 'clickhouse', label: 'ClickHouse' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'kafka', label: 'Apache Kafka' },
]
export const outputOptions = ['Payload', 'Headers', 'Status Code', 'Topic'].map(value => ({
  value: value.toLowerCase().replaceAll(' ', '-'),
  label: value,
}))
export const treeOptions: TreeOption[] = [
  {
    value: 'Global',
    label: 'Global',
    children: [
      {
        value: 'settings',
        label: 'settings',
        children: [
          { value: 'timeout', label: 'timeout' },
          { value: 'retries', label: 'retries' },
        ],
      },
      { value: 'config', label: 'config' },
    ],
  },
  {
    value: 'Flow',
    label: 'Flow',
    children: [
      { value: 'request', label: 'request' },
      { value: 'response', label: 'response' },
    ],
  },
  {
    value: 'Node',
    label: 'Node',
    children: [
      { value: 'id', label: 'id' },
      { value: 'name', label: 'name' },
    ],
  },
]

export const iconNames = [
  'check',
  'chevron-down',
  'chevron-right',
  'close',
  'search',
  'spinner',
  'caret-down',
  'caret-up',
] as const
