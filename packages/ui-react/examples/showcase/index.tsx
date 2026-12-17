import { useState } from 'react'
import {
  TextInput,
  Textarea,
  InputGroup,
  InputNumber,
  RangeInput,
  Checkbox,
  CheckboxGroup,
  Radio,
  RadioGroup,
  Switch,
  Segmented,
  Select,
  SearchSelect,
  MultiSelect,
  AsyncSearchSelect,
  TreeSelect,
  FormRow,
  Alert,
  Button,
  CodeEditor,
  Collapse,
  Dialog,
  Drawer,
  DateTimePicker,
  EditableList,
  Icon,
  IconButton,
  Loading,
  Popover,
  Tabs,
  Tag,
  Tooltip,
  TypedInput,
} from '../../src'
import { defaults, type Settings } from './model'
import '../../src/theme.css'
import {
  iconNames,
  methods,
  typedOptions,
  typedChoiceOptions,
  dataSources,
  asyncDataSources,
  outputOptions,
  treeOptions,
} from '../../../ui-browser/examples/options'

interface ShowcaseProps {
  initial?: Settings
  onChange?: (draft: Settings) => void
  embedded?: boolean
}
export function ComponentShowcase({
  initial = defaults,
  onChange,
  embedded = false,
}: ShowcaseProps) {
  const [data, setData] = useState(initial)
  const [snapshot, setSnapshot] = useState(initial)
  const [saved, setSaved] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [popoverOpen, setPopoverOpen] = useState(false)
  function update(patch: Partial<Settings>) {
    const next = { ...data, ...patch }
    setData(next)
    setSaved(false)
    onChange?.(next)
  }
  function changed<K extends keyof Settings>(key: K) {
    return (value: Settings[K]) => update({ [key]: value })
  }
  return (
    <main className="w-full min-w-0 bg-(--fui-surface-hover) px-3 py-3 text-(--fui-text)">
      <header className="mb-4">
        <h1 className="m-0 text-[22px] font-semibold">Node-RED Form Components</h1>
        <p className="mt-1 mb-0 text-[13px] text-(--fui-interactive)">
          React components · UnoCSS · Node configuration preview
        </p>
      </header>

      <section className="overflow-visible rounded-(--fui-radius) border border-(--fui-border-soft) bg-(--fui-surface)">
        <div className="flex h-(--fui-header-height) items-center border-b border-(--fui-border-soft) px-4">
          <span className="text-[14px] font-semibold">Node properties</span>
        </div>

        <div className="flex min-w-0 flex-col gap-3 p-3">
          <FormRow layout="vertical" label="Name">
            <TextInput
              value={data.name}
              onChange={changed('name')}
              description="Optional display name for this node."
            />
          </FormRow>

          <FormRow layout="vertical" label="Timeout">
            <InputNumber
              value={data.timeout}
              min={0}
              step={1000}
              unit="milliseconds"
              onChange={changed('timeout')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Method">
            <Select options={methods} value={data.method} onChange={changed('method')} />
          </FormRow>

          <FormRow layout="vertical" label="Typed Option Values">
            <div className="space-y-3">
              <Select
                options={typedOptions}
                value={data.typedValue}
                onChange={changed('typedValue')}
              />
              <Segmented
                options={typedOptions}
                value={data.typedValue}
                onChange={changed('typedValue')}
              />
              <CheckboxGroup
                options={typedChoiceOptions}
                value={data.typedChecks}
                onChange={changed('typedChecks')}
              />
              <RadioGroup
                name="typed-values"
                options={typedChoiceOptions}
                value={data.typedRadio}
                onChange={changed('typedRadio')}
              />
            </div>
          </FormRow>

          <FormRow layout="vertical" label="Search Select">
            <SearchSelect
              options={dataSources}
              value={data.source}
              placeholder="Select data source..."
              onChange={changed('source')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Async Search Select">
            <AsyncSearchSelect
              value={data.asyncSource}
              placeholder="Search remote data sources..."
              searchPlaceholder="Type to search..."
              loadingLabel="Searching data sources..."
              debounceMs={300}
              loadOptions={async (query, signal) => {
                await new Promise<void>((resolve, reject) => {
                  const timeout = setTimeout(resolve, 350)
                  signal.addEventListener(
                    'abort',
                    () => {
                      clearTimeout(timeout)
                      reject(new DOMException('Request aborted', 'AbortError'))
                    },
                    { once: true },
                  )
                })
                const normalizedQuery = query.trim().toLowerCase()
                return asyncDataSources.filter(option =>
                  option.label.toLowerCase().includes(normalizedQuery),
                )
              }}
              onChange={changed('asyncSource')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Multi Select">
            <MultiSelect
              options={outputOptions}
              value={data.outputs}
              placeholder="Select outputs..."
              onChange={changed('outputs')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Tree Select">
            <TreeSelect
              options={treeOptions}
              value={data.treeValue}
              onChange={changed('treeValue')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Typed Input">
            <TypedInput
              value={data.typedInputValue}
              type={data.typedInputType}
              onChange={(typedInputValue, typedInputType) =>
                update({ typedInputValue, typedInputType })
              }
              placeholder="Enter a value"
            />
          </FormRow>
          <FormRow layout="vertical" label="Trigger">
            <Segmented
              options={['Manual', 'Interval', 'Cron']}
              value={data.trigger}
              onChange={changed('trigger')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Checkbox">
            <Checkbox
              label="Enable request caching"
              checked={data.cache}
              onChange={changed('cache')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Outputs">
            <CheckboxGroup
              options={outputOptions}
              value={data.enabledOutputs}
              onChange={changed('enabledOutputs')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Radio">
            <Radio
              name="default-output"
              label="Default output"
              checked={data.defaultOutput}
              onChange={changed('defaultOutput')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Response">
            <RadioGroup
              name="response-mode"
              options={['Automatic', 'String', 'JSON'].map(value => ({ value, label: value }))}
              value={data.responseMode}
              onChange={changed('responseMode')}
            />
          </FormRow>

          <FormRow layout="vertical" label="Switch">
            <div className="space-y-3">
              <Switch label="Enable retry" checked={data.retry} onChange={changed('retry')} />
              <Switch
                label="Follow redirects"
                checked={data.followRedirects}
                onChange={changed('followRedirects')}
              />
            </div>
          </FormRow>

          <FormRow layout="vertical" label="Disabled" labelClass="text-(--fui-text-subtle)">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Checkbox label="Checkbox" disabled />
              <Radio name="disabled-radio" label="Radio" disabled />
              <Switch label="Switch" disabled />
            </div>
          </FormRow>

          <div className="mt-1 border-t border-(--fui-border-soft) pt-3">
            <h2 className="mb-5 text-[14px] font-semibold">Common Components</h2>
            <div className="flex min-w-0 flex-col gap-3">
              <FormRow layout="vertical" label="Field status">
                <div className="grid max-w-[520px] gap-2">
                  <TextInput value="Check this value" status="warning" />
                  <Select options={methods} value="GET" status="error" />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Button">
                <div className="flex flex-wrap gap-2">
                  <Button>Default</Button>
                  <Button variant="primary">Primary</Button>
                  <Button variant="danger">Delete</Button>
                  <Button disabled>Disabled</Button>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Icon Button">
                <div className="flex gap-1">
                  <IconButton label="Add">+</IconButton>
                  <IconButton label="Edit">✎</IconButton>
                  <IconButton label="More">⋯</IconButton>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Editable List">
                <div className="w-full max-w-[680px] space-y-2">
                  <p className="m-0 text-[12px] text-(--fui-text-muted)">
                    Edit MQTT property mappings, add rows, remove rows, or drag the handle to
                    reorder.
                  </p>
                  <EditableList
                    items={data.mappings}
                    sortable
                    addButton="Add mapping"
                    createItem={() => ({ property: '', payloadKey: '' })}
                    onChange={changed('mappings')}
                    header={
                      <div className="grid grid-cols-2 gap-2 px-3 py-2">
                        <span>Device property</span>
                        <span>Payload JSON key</span>
                      </div>
                    }
                    renderItem={({ item, onChange }) => (
                      <div className="grid grid-cols-2 gap-2">
                        <TextInput
                          value={item.property}
                          placeholder="e.g. temperature"
                          onChange={value => onChange({ ...item, property: value })}
                        />
                        <TextInput
                          value={item.payloadKey}
                          placeholder="e.g. sensor.temp"
                          onChange={value => onChange({ ...item, payloadKey: value })}
                        />
                      </div>
                    )}
                  />
                  <p className="m-0 text-[12px] text-(--fui-text-muted)">
                    {data.mappings.length} mapping{data.mappings.length === 1 ? '' : 's'}
                  </p>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Code Editor">
                <div className="w-full max-w-[680px]">
                  <CodeEditor
                    language="javascript"
                    value={data.code}
                    onChange={changed('code')}
                    height={220}
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Date & Time">
                <div className="grid max-w-[680px] gap-2 sm:grid-cols-3">
                  <DateTimePicker mode="date" value={data.runDate} onChange={changed('runDate')} />
                  <DateTimePicker
                    mode="time"
                    value={data.runTime}
                    onChange={value => changed('runTime')(String(value))}
                  />
                  <DateTimePicker
                    mode="datetime"
                    value={data.runAt}
                    onChange={value => changed('runAt')(String(value))}
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Date Range">
                <div className="grid max-w-[680px] gap-2 sm:grid-cols-2">
                  <DateTimePicker
                    mode="date-range"
                    value={data.dateRange}
                    onChange={changed('dateRange')}
                  />
                  <DateTimePicker
                    mode="datetime-range"
                    value={data.scheduleRange}
                    onChange={changed('scheduleRange')}
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Range Input">
                <div className="max-w-[520px]">
                  <RangeInput
                    value={data.threshold}
                    min={0}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={changed('threshold')}
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Tooltip">
                <Tooltip content="Set a threshold from 0 to 100 percent." placement="top">
                  <Button variant="default">Hover or focus for help</Button>
                </Tooltip>
              </FormRow>
              <FormRow layout="vertical" label="Popover">
                <Popover
                  trigger="Advanced details"
                  open={popoverOpen}
                  onOpenChange={setPopoverOpen}
                >
                  <div className="w-64 space-y-2 text-[13px]">
                    <p className="m-0 font-semibold">Advanced settings</p>
                    <p className="m-0 text-(--fui-text-muted)">
                      This panel is positioned independently of the surrounding form overflow.
                    </p>
                    <Button onClick={() => setPopoverOpen(false)}>Close</Button>
                  </div>
                </Popover>
              </FormRow>
              <FormRow layout="vertical" label="Icons">
                <div className="flex flex-wrap gap-3">
                  {iconNames.map(name => (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1.5 rounded border border-(--fui-border-soft) px-2 py-1 text-[12px]"
                    >
                      <Icon name={name} className="size-4 text-(--fui-interactive)" />
                      {name}
                    </span>
                  ))}
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Textarea">
                <div className="w-full max-w-[520px]">
                  <Textarea
                    rows={4}
                    value={data.expression}
                    onChange={changed('expression')}
                    description="JavaScript expression or template."
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Input Group">
                <div className="w-full max-w-[520px]">
                  <InputGroup prefix="msg." value={data.property} onChange={changed('property')} />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Tabs">
                <Tabs
                  defaultValue="general"
                  items={[
                    { id: 'general', label: 'General', content: 'General tab content' },
                    { id: 'security', label: 'Security', content: 'Security settings' },
                    { id: 'advanced', label: 'Advanced', content: 'Advanced options' },
                  ]}
                />
              </FormRow>
              <FormRow layout="vertical" label="Collapse">
                <div className="w-full max-w-[620px]">
                  <Collapse title="Advanced settings" defaultOpen extra="Optional">
                    Advanced configuration can be placed here.
                  </Collapse>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Alert">
                <div className="w-full max-w-[620px] space-y-2">
                  <Alert>This node will use the current flow context.</Alert>
                  <Alert status="warning">Changes require the flow to be redeployed.</Alert>
                  <Alert status="error">Unable to connect to the selected server.</Alert>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Tag / Badge">
                <div className="flex items-center gap-2">
                  <Tag>string</Tag>
                  <Tag variant="info">connected</Tag>
                  <Tag variant="warning">modified</Tag>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Loading">
                <Loading />
              </FormRow>
              <FormRow layout="vertical" label="Overlay">
                <div className="flex gap-2">
                  <Button onClick={() => setDialogOpen(true)}>Open Dialog</Button>
                  <Button onClick={() => setDrawerOpen(true)}>Open Drawer</Button>
                </div>
              </FormRow>
            </div>
          </div>
        </div>

        {!embedded && (
          <footer className="flex items-center justify-end gap-2 border-t border-(--fui-border-soft) bg-(--fui-surface-soft) px-4 py-3">
            <span aria-live="polite" className="mr-auto text-[12px] text-(--fui-interactive)">
              {saved ? 'Changes saved' : ''}
            </span>
            <button
              type="button"
              onClick={() => {
                setData(snapshot)
                setSaved(false)
              }}
              className="h-(--fui-button-height) rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface) px-4 text-[13px] hover:bg-(--fui-surface-hover)"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setSnapshot(data)
                setSaved(true)
              }}
              className="h-(--fui-button-height) rounded-(--fui-radius) border border-(--fui-accent-hover) bg-(--fui-accent) px-4 text-[13px] text-white hover:bg-(--fui-accent-hover)"
            >
              Done
            </button>
          </footer>
        )}
      </section>
      <Dialog
        open={dialogOpen}
        title="Configure server"
        onClose={() => setDialogOpen(false)}
        footer={
          <>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setDialogOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormRow layout="vertical" label="Server">
            <TextInput defaultValue="localhost" />
          </FormRow>
          <FormRow layout="vertical" label="Port">
            <InputNumber defaultValue={1880} min={1} max={65535} />
          </FormRow>
        </div>
      </Dialog>
      <Drawer
        open={drawerOpen}
        title="Node configuration"
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setDrawerOpen(false)}>
              Done
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormRow layout="vertical" label="Name">
            <TextInput defaultValue="HTTP Request" />
          </FormRow>
          <FormRow layout="vertical" label="URL">
            <TextInput defaultValue="https://example.com" />
          </FormRow>
          <FormRow layout="vertical" label="Description">
            <Textarea rows={4} placeholder="Add a description" />
          </FormRow>
        </div>
      </Drawer>
    </main>
  )
}
