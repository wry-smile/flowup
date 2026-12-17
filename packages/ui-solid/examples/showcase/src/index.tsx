import { createSignal } from 'solid-js'
import '../../../src/theme.css'

import { Alert } from '../../../src/alert'
import { AsyncSearchSelect } from '../../../src/async-search-select'
import { Button } from '../../../src/button'
import { CodeEditor } from '../../../src/code-editor'
import { Checkbox } from '../../../src/checkbox'
import { CheckboxGroup } from '../../../src/checkbox-group'
import { Collapse } from '../../../src/collapse'
import { Dialog } from '../../../src/dialog'
import { Drawer } from '../../../src/drawer'
import { DateTimePicker, type DateTimeValue } from '../../../src/date-time-picker'
import { EditableList, type EditableListItemProps } from '../../../src/editable-list'
import { FormRow } from '../../../src/form-row'
import { IconButton } from '../../../src/icon-button'
import { Icon } from '../../../src/icons'
import { TextInput } from '../../../src/input'
import { InputGroup } from '../../../src/input-group'
import { InputNumber } from '../../../src/input-number'
import { Loading } from '../../../src/loading'
import { MultiSelect } from '../../../src/multi-select'
import { Popover } from '../../../src/popover'
import { RangeInput } from '../../../src/range-input'
import { Radio } from '../../../src/radio'
import { RadioGroup } from '../../../src/radio-group'
import { SearchSelect } from '../../../src/search-select'
import { Segmented } from '../../../src/segmented'
import { Select, type OptionValue } from '../../../src/select'
import { Switch } from '../../../src/switch'
import { Tabs } from '../../../src/tabs'
import { Tag } from '../../../src/tag'
import { Textarea } from '../../../src/textarea'
import { Tooltip } from '../../../src/tooltip'
import { TreeSelect } from '../../../src/tree-select'
import { TypedInput, type TypedInputType, type TypedInputValue } from '../../../src/typed-input'

import {
  iconNames,
  methods,
  typedOptions,
  typedChoiceOptions,
  dataSources,
  asyncDataSources,
  outputOptions,
  treeOptions,
} from '../../../../ui-browser/examples/options'
interface EditableMapping {
  property: string
  payloadKey: string
}

export function ComponentShowcase(props: { embedded?: boolean } = {}) {
  const [name, setName] = createSignal('HTTP Request')
  const [timeout, setTimeoutValue] = createSignal<number | null>(10000)
  const [method, setMethod] = createSignal<string | null>('GET')
  const [typedValue, setTypedValue] = createSignal<OptionValue | null>(false)
  const [typedChecks, setTypedChecks] = createSignal<OptionValue[]>([true, 3])
  const [typedRadio, setTypedRadio] = createSignal<OptionValue | null>('auto')
  const [source, setSource] = createSignal<string | null>('')
  const [asyncSource, setAsyncSource] = createSignal<string | null>('')
  const [outputs, setOutputs] = createSignal<string[]>([])
  const [treeValue, setTreeValue] = createSignal<OptionValue | null>('timeout')
  const [trigger, setTrigger] = createSignal<OptionValue | null>('Manual')
  const [cache, setCache] = createSignal(true)
  const [enabledOutputs, setEnabledOutputs] = createSignal<OptionValue[]>(['payload', 'headers'])
  const [defaultOutput, setDefaultOutput] = createSignal(true)
  const [responseMode, setResponseMode] = createSignal<OptionValue | null>('Automatic')
  const [retry, setRetry] = createSignal(true)
  const [followRedirects, setFollowRedirects] = createSignal(false)
  const [saved, setSaved] = createSignal(false)
  const [dialogOpen, setDialogOpen] = createSignal(false)
  const [drawerOpen, setDrawerOpen] = createSignal(false)
  const [mappings, setMappings] = createSignal<EditableMapping[]>([
    { property: 'temperature', payloadKey: 'temperature' },
    { property: 'enabled', payloadKey: 'status.enabled' },
  ])
  const [typedInputType, setTypedInputType] = createSignal<TypedInputType>('str')
  const [typedInputValue, setTypedInputValue] = createSignal<TypedInputValue>('payload')
  const [code, setCode] = createSignal('return msg.payload;')
  const [runDate, setRunDate] = createSignal<DateTimeValue | null>('2026-10-19')
  const [runAt, setRunAt] = createSignal('2026-10-19 09:30:15')
  const [runTime, setRunTime] = createSignal('09:30:15')
  const [dateRange, setDateRange] = createSignal<DateTimeValue | null>({
    start: '2026-10-01',
    end: '2026-10-19',
  })
  const [scheduleRange, setScheduleRange] = createSignal<DateTimeValue | null>({
    start: '2026-10-01 09:00:00',
    end: '2026-10-19 17:30:00',
  })
  const [threshold, setThreshold] = createSignal(65)
  const [popoverOpen, setPopoverOpen] = createSignal(false)

  function reset() {
    setName('HTTP Request')
    setTimeoutValue(10000)
    setMethod('GET')
    setTypedValue(false)
    setTypedChecks([true, 3])
    setTypedRadio('auto')
    setSource('')
    setAsyncSource('')
    setOutputs([])
    setTreeValue('timeout')
    setTrigger('Manual')
    setCache(true)
    setEnabledOutputs(['payload', 'headers'])
    setDefaultOutput(true)
    setResponseMode('Automatic')
    setRetry(true)
    setFollowRedirects(false)
    setSaved(false)
    setMappings([
      { property: 'temperature', payloadKey: 'temperature' },
      { property: 'enabled', payloadKey: 'status.enabled' },
    ])
    setTypedInputType('str')
    setTypedInputValue('payload')
    setCode('return msg.payload;')
    setRunDate('2026-10-19')
    setRunTime('09:30:15')
    setRunAt('2026-10-19 09:30:15')
    setDateRange({ start: '2026-10-01', end: '2026-10-19' })
    setScheduleRange({ start: '2026-10-01 09:00:00', end: '2026-10-19 17:30:00' })
    setThreshold(65)
    setPopoverOpen(false)
  }

  function changed<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value)
      setSaved(false)
    }
  }

  return (
    <main class="w-full min-w-0 bg-(--fui-surface-hover) px-3 py-3 text-(--fui-text)">
      <header class="mb-4">
        <h1 class="m-0 text-[22px] font-semibold">Node-RED Form Components</h1>
        <p class="mt-1 mb-0 text-[13px] text-(--fui-interactive)">
          Solid components · UnoCSS · Node configuration preview
        </p>
      </header>

      <section class="overflow-visible rounded-(--fui-radius) border border-(--fui-border-soft) bg-(--fui-surface)">
        <div class="flex h-(--fui-header-height) items-center border-b border-(--fui-border-soft) px-4">
          <span class="text-[14px] font-semibold">Node properties</span>
        </div>

        <div class="flex min-w-0 flex-col gap-3 p-3">
          <FormRow layout="vertical" label="Name">
            <TextInput
              value={name()}
              onChange={changed(setName)}
              description="Optional display name for this node."
            />
          </FormRow>

          <FormRow layout="vertical" label="Timeout">
            <InputNumber
              value={timeout()}
              min={0}
              step={1000}
              unit="milliseconds"
              onChange={changed(setTimeoutValue)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Method">
            <Select options={methods} value={method()} onChange={changed(setMethod)} />
          </FormRow>

          <FormRow layout="vertical" label="Typed Option Values">
            <div class="space-y-3">
              <Select
                options={typedOptions}
                value={typedValue()}
                onChange={changed(setTypedValue)}
              />
              <Segmented
                options={typedOptions}
                value={typedValue()}
                onChange={changed(setTypedValue)}
              />
              <CheckboxGroup
                options={typedChoiceOptions}
                value={typedChecks()}
                onChange={changed(setTypedChecks)}
              />
              <RadioGroup
                name="typed-values"
                options={typedChoiceOptions}
                value={typedRadio()}
                onChange={changed(setTypedRadio)}
              />
            </div>
          </FormRow>

          <FormRow layout="vertical" label="Search Select">
            <SearchSelect
              options={dataSources}
              value={source()}
              placeholder="Select data source..."
              onChange={changed(setSource)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Async Search Select">
            <AsyncSearchSelect
              value={asyncSource()}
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
              onChange={value => changed(setAsyncSource)(value)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Multi Select">
            <MultiSelect
              options={outputOptions}
              value={outputs()}
              placeholder="Select outputs..."
              onChange={changed(setOutputs)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Tree Select">
            <TreeSelect
              options={treeOptions}
              value={treeValue()}
              onChange={changed(setTreeValue)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Typed Input">
            <TypedInput
              value={typedInputValue()}
              type={typedInputType()}
              onChange={(value, type) => {
                setTypedInputValue(value)
                setTypedInputType(type)
              }}
              placeholder="Enter a value"
            />
          </FormRow>

          <FormRow layout="vertical" label="Trigger">
            <Segmented
              options={['Manual', 'Interval', 'Cron']}
              value={trigger()}
              onChange={changed(setTrigger)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Checkbox">
            <Checkbox
              label="Enable request caching"
              checked={cache()}
              onChange={changed(setCache)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Outputs">
            <CheckboxGroup
              options={outputOptions}
              value={enabledOutputs()}
              onChange={changed(setEnabledOutputs)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Radio">
            <Radio
              name="default-output"
              label="Default output"
              checked={defaultOutput()}
              onChange={() => changed(setDefaultOutput)(true)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Response">
            <RadioGroup
              name="response-mode"
              options={['Automatic', 'String', 'JSON'].map(value => ({ value, label: value }))}
              value={responseMode()}
              onChange={changed(setResponseMode)}
            />
          </FormRow>

          <FormRow layout="vertical" label="Switch">
            <div class="space-y-3">
              <Switch label="Enable retry" checked={retry()} onChange={changed(setRetry)} />
              <Switch
                label="Follow redirects"
                checked={followRedirects()}
                onChange={changed(setFollowRedirects)}
              />
            </div>
          </FormRow>

          <FormRow layout="vertical" label="Disabled" labelClass="text-(--fui-text-subtle)">
            <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Checkbox label="Checkbox" disabled />
              <Radio name="disabled-radio" label="Radio" disabled />
              <Switch label="Switch" disabled />
            </div>
          </FormRow>

          <div class="mt-1 border-t border-(--fui-border-soft) pt-3">
            <h2 class="mb-5 text-[14px] font-semibold">Common Components</h2>
            <div class="flex min-w-0 flex-col gap-3">
              <FormRow layout="vertical" label="Field status">
                <div class="grid max-w-[520px] gap-2">
                  <TextInput value="Check this value" status="warning" />
                  <Select options={methods} value="GET" status="error" />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Button">
                <div class="flex flex-wrap gap-2">
                  <Button>Default</Button>
                  <Button variant="primary">Primary</Button>
                  <Button variant="danger">Delete</Button>
                  <Button disabled>Disabled</Button>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Icon Button">
                <div class="flex gap-1">
                  <IconButton label="Add">+</IconButton>
                  <IconButton label="Edit">✎</IconButton>
                  <IconButton label="More">⋯</IconButton>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Editable List">
                <div class="w-full max-w-[680px] space-y-2">
                  <p class="m-0 text-[12px] text-(--fui-text-muted)">
                    Edit MQTT property mappings, add rows, remove rows, or drag the handle to
                    reorder.
                  </p>
                  <EditableList<EditableMapping>
                    items={mappings()}
                    sortable
                    addButton="Add mapping"
                    createItem={() => ({ property: '', payloadKey: '' })}
                    onChange={setMappings}
                    header={
                      <div class="grid grid-cols-2 gap-2 px-3 py-2">
                        <span>Device property</span>
                        <span>Payload JSON key</span>
                      </div>
                    }
                    renderItem={({ item, onChange }: EditableListItemProps<EditableMapping>) => (
                      <div class="grid grid-cols-2 gap-2">
                        <TextInput
                          value={item().property}
                          placeholder="e.g. temperature"
                          onChange={value => onChange({ ...item(), property: value })}
                        />
                        <TextInput
                          value={item().payloadKey}
                          placeholder="e.g. sensor.temp"
                          onChange={value => onChange({ ...item(), payloadKey: value })}
                        />
                      </div>
                    )}
                  />
                  <p class="m-0 text-[12px] text-(--fui-text-muted)">
                    {mappings().length} mapping{mappings().length === 1 ? '' : 's'}
                  </p>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Code Editor">
                <div class="w-full max-w-[680px]">
                  <CodeEditor
                    language="javascript"
                    value={code()}
                    onChange={changed(setCode)}
                    height={220}
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Date & Time">
                <div class="grid max-w-[680px] gap-2 sm:grid-cols-3">
                  <DateTimePicker mode="date" value={runDate()} onChange={changed(setRunDate)} />
                  <DateTimePicker
                    mode="time"
                    value={runTime()}
                    onChange={value => changed(setRunTime)(String(value))}
                  />
                  <DateTimePicker
                    mode="datetime"
                    value={runAt()}
                    onChange={value => changed(setRunAt)(String(value))}
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Date Range">
                <div class="grid max-w-[680px] gap-2 sm:grid-cols-2">
                  <DateTimePicker
                    mode="date-range"
                    value={dateRange()}
                    onChange={changed(setDateRange)}
                  />
                  <DateTimePicker
                    mode="datetime-range"
                    value={scheduleRange()}
                    onChange={changed(setScheduleRange)}
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Range Input">
                <div class="max-w-[520px]">
                  <RangeInput
                    value={threshold()}
                    min={0}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={changed(setThreshold)}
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
                  open={popoverOpen()}
                  onOpenChange={setPopoverOpen}
                >
                  <div class="w-64 space-y-2 text-[13px]">
                    <p class="m-0 font-semibold">Advanced settings</p>
                    <p class="m-0 text-(--fui-text-muted)">
                      This panel is positioned independently of the surrounding form overflow.
                    </p>
                    <Button onClick={() => setPopoverOpen(false)}>Close</Button>
                  </div>
                </Popover>
              </FormRow>
              <FormRow layout="vertical" label="Icons">
                <div class="flex flex-wrap gap-3">
                  {iconNames.map(name => (
                    <span class="inline-flex items-center gap-1.5 rounded border border-(--fui-border-soft) px-2 py-1 text-[12px]">
                      <Icon name={name} class="size-4 text-(--fui-interactive)" />
                      {name}
                    </span>
                  ))}
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Textarea">
                <div class="w-full max-w-[520px]">
                  <Textarea
                    rows={4}
                    value="return msg.payload;"
                    description="JavaScript expression or template."
                  />
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Input Group">
                <div class="w-full max-w-[520px]">
                  <InputGroup prefix="msg." value="payload" />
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
                <div class="w-full max-w-[620px]">
                  <Collapse title="Advanced settings" defaultOpen extra="Optional">
                    Advanced configuration can be placed here.
                  </Collapse>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Alert">
                <div class="w-full max-w-[620px] space-y-2">
                  <Alert>This node will use the current flow context.</Alert>
                  <Alert status="warning">Changes require the flow to be redeployed.</Alert>
                  <Alert status="error">Unable to connect to the selected server.</Alert>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Tag / Badge">
                <div class="flex items-center gap-2">
                  <Tag>string</Tag>
                  <Tag variant="info">connected</Tag>
                  <Tag variant="warning">modified</Tag>
                </div>
              </FormRow>
              <FormRow layout="vertical" label="Loading">
                <Loading />
              </FormRow>
              <FormRow layout="vertical" label="Overlay">
                <div class="flex gap-2">
                  <Button onClick={() => setDialogOpen(true)}>Open Dialog</Button>
                  <Button onClick={() => setDrawerOpen(true)}>Open Drawer</Button>
                </div>
              </FormRow>
            </div>
          </div>
        </div>

        {!props.embedded && (
          <footer class="flex items-center justify-end gap-2 border-t border-(--fui-border-soft) bg-(--fui-surface-soft) px-4 py-3">
            <span aria-live="polite" class="mr-auto text-[12px] text-(--fui-interactive)">
              {saved() ? 'Changes saved' : ''}
            </span>
            <button
              type="button"
              onClick={reset}
              class="h-(--fui-button-height) rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface) px-4 text-[13px] hover:bg-(--fui-surface-hover)"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setSaved(true)}
              class="h-(--fui-button-height) rounded-(--fui-radius) border border-(--fui-accent-hover) bg-(--fui-accent) px-4 text-[13px] text-white hover:bg-(--fui-accent-hover)"
            >
              Done
            </button>
          </footer>
        )}
      </section>
      <Dialog
        open={dialogOpen()}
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
        <div class="space-y-4">
          <FormRow layout="vertical" label="Server">
            <TextInput defaultValue="localhost" />
          </FormRow>
          <FormRow layout="vertical" label="Port">
            <InputNumber defaultValue={1880} min={1} max={65535} />
          </FormRow>
        </div>
      </Dialog>
      <Drawer
        open={drawerOpen()}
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
        <div class="space-y-4">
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
