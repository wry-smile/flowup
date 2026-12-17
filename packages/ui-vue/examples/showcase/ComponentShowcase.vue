<script setup lang="ts">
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
import { ref, shallowRef } from 'vue'
const props = defineProps<ShowcaseProps>()
const data = shallowRef<Settings>({ ...defaults, ...props.initial })
const snapshot = shallowRef(data.value)
const saved = ref(false)
const dialogOpen = ref(false)
const drawerOpen = ref(false)
const popoverOpen = ref(false)
function update(patch: Partial<Settings>) {
  data.value = { ...data.value, ...patch }
  saved.value = false
  props.onChange?.(data.value)
}
const loadOptions = async (query: string, signal: AbortSignal) => {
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
  return asyncDataSources.filter(option => option.label.toLowerCase().includes(normalizedQuery))
}
</script>
<template>
  <main data-fui-root class="w-full min-w-0 bg-(--fui-surface-hover) px-3 py-3 text-(--fui-text)">
    <header class="mb-4">
      <h1 class="m-0 text-[22px] font-semibold">Node-RED Form Components</h1>
      <p class="mt-1 mb-0 text-[13px] text-(--fui-interactive)">
        Vue components · UnoCSS · Node configuration preview
      </p>
    </header>

    <section
      class="overflow-visible rounded-(--fui-radius) border border-(--fui-border-soft) bg-(--fui-surface)"
    >
      <div
        class="flex h-(--fui-header-height) items-center border-b border-(--fui-border-soft) px-4"
      >
        <span class="text-[14px] font-semibold">Node properties</span>
      </div>

      <div class="flex min-w-0 flex-col gap-3 p-3">
        <FormRow layout="vertical" label="Name">
          <TextInput
            :value="data.name"
            @change="update({ name: $event })"
            description="Optional display name for this node."
          />
        </FormRow>

        <FormRow layout="vertical" label="Timeout">
          <InputNumber
            :value="data.timeout"
            :min="0"
            :step="1000"
            unit="milliseconds"
            @change="update({ timeout: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Method">
          <Select :options="methods" :value="data.method" @change="update({ method: $event })" />
        </FormRow>

        <FormRow layout="vertical" label="Typed Option Values">
          <div class="space-y-3">
            <Select
              :options="typedOptions"
              :value="data.typedValue"
              @change="update({ typedValue: $event })"
            />
            <Segmented
              :options="typedOptions"
              :value="data.typedValue"
              @change="update({ typedValue: $event })"
            />
            <CheckboxGroup
              :options="typedChoiceOptions"
              :value="data.typedChecks"
              @change="update({ typedChecks: $event })"
            />
            <RadioGroup
              name="typed-values"
              :options="typedChoiceOptions"
              :value="data.typedRadio"
              @change="update({ typedRadio: $event })"
            />
          </div>
        </FormRow>

        <FormRow layout="vertical" label="Search Select">
          <SearchSelect
            :options="dataSources"
            :value="data.source"
            placeholder="Select data source..."
            @change="update({ source: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Async Search Select">
          <AsyncSearchSelect
            :value="data.asyncSource"
            placeholder="Search remote data sources..."
            searchPlaceholder="Type to search..."
            loadingLabel="Searching data sources..."
            :debounceMs="300"
            :load-options="loadOptions"
            @change="update({ asyncSource: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Multi Select">
          <MultiSelect
            :options="outputOptions"
            :value="data.outputs"
            placeholder="Select outputs..."
            @change="update({ outputs: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Tree Select">
          <TreeSelect
            :options="treeOptions"
            :value="data.treeValue"
            @change="update({ treeValue: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Typed Input">
          <TypedInput
            :value="data.typedInputValue"
            :type="data.typedInputType"
            @change="
              (typedInputValue, typedInputType) => update({ typedInputValue, typedInputType })
            "
            placeholder="Enter a value"
          />
        </FormRow>
        <FormRow layout="vertical" label="Trigger">
          <Segmented
            :options="['Manual', 'Interval', 'Cron']"
            :value="data.trigger"
            @change="update({ trigger: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Checkbox">
          <Checkbox
            label="Enable request caching"
            :checked="data.cache"
            @change="update({ cache: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Outputs">
          <CheckboxGroup
            :options="outputOptions"
            :value="data.enabledOutputs"
            @change="update({ enabledOutputs: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Radio">
          <Radio
            name="default-output"
            label="Default output"
            :checked="data.defaultOutput"
            @change="update({ defaultOutput: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Response">
          <RadioGroup
            name="response-mode"
            :options="['Automatic', 'String', 'JSON'].map(value => ({ value, label: value }))"
            :value="data.responseMode"
            @change="update({ responseMode: $event })"
          />
        </FormRow>

        <FormRow layout="vertical" label="Switch">
          <div class="space-y-3">
            <Switch
              label="Enable retry"
              :checked="data.retry"
              @change="update({ retry: $event })"
            />
            <Switch
              label="Follow redirects"
              :checked="data.followRedirects"
              @change="update({ followRedirects: $event })"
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
                <Select :options="methods" value="GET" status="error" />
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
                  Edit MQTT property mappings, add rows, remove rows, or drag the handle to reorder.
                </p>
                <EditableList
                  :items="data.mappings"
                  sortable
                  add-button="Add mapping"
                  :create-item="() => ({ property: '', payloadKey: '' })"
                  @change="update({ mappings: $event })"
                >
                  <template #header
                    ><div class="grid grid-cols-2 gap-2 px-3 py-2">
                      <span>Property</span><span>Payload key</span>
                    </div></template
                  >
                  <template #default="{ item, onChange }"
                    ><div class="grid grid-cols-2 gap-2">
                      <TextInput
                        :value="item.property"
                        placeholder="e.g. temperature"
                        @change="onChange({ ...item, property: $event })"
                      /><TextInput
                        :value="item.payloadKey"
                        placeholder="e.g. sensor.temp"
                        @change="onChange({ ...item, payloadKey: $event })"
                      /></div
                  ></template>
                </EditableList>
                <p class="m-0 text-[12px] text-(--fui-text-muted)">
                  {{ data.mappings.length }} mapping{{ data.mappings.length === 1 ? '' : 's' }}
                </p>
              </div>
            </FormRow>
            <FormRow layout="vertical" label="Code Editor">
              <div class="w-full max-w-[680px]">
                <CodeEditor
                  language="javascript"
                  :value="data.code"
                  @change="update({ code: $event })"
                  :height="220"
                />
              </div>
            </FormRow>
            <FormRow layout="vertical" label="Date & Time">
              <div class="grid max-w-[680px] gap-2 sm:grid-cols-3">
                <DateTimePicker
                  mode="date"
                  :value="data.runDate"
                  @change="update({ runDate: $event })"
                />
                <DateTimePicker
                  mode="time"
                  :value="data.runTime"
                  @change="update({ runTime: String($event ?? '') })"
                />
                <DateTimePicker
                  mode="datetime"
                  :value="data.runAt"
                  @change="update({ runAt: String($event ?? '') })"
                />
              </div>
            </FormRow>
            <FormRow layout="vertical" label="Date Range">
              <div class="grid max-w-[680px] gap-2 sm:grid-cols-2">
                <DateTimePicker
                  mode="date-range"
                  :value="data.dateRange"
                  @change="update({ dateRange: $event })"
                />
                <DateTimePicker
                  mode="datetime-range"
                  :value="data.scheduleRange"
                  @change="update({ scheduleRange: $event })"
                />
              </div>
            </FormRow>
            <FormRow layout="vertical" label="Range Input">
              <div class="max-w-[520px]">
                <RangeInput
                  :value="data.threshold"
                  :min="0"
                  :max="100"
                  :step="5"
                  unit="%"
                  @change="update({ threshold: $event })"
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
                :open="popoverOpen"
                @open-change="popoverOpen = $event"
              >
                <div class="w-64 space-y-2 text-[13px]">
                  <p class="m-0 font-semibold">Advanced settings</p>
                  <p class="m-0 text-(--fui-text-muted)">
                    This panel is positioned independently of the surrounding form overflow.
                  </p>
                  <Button @click="popoverOpen = false">Close</Button>
                </div>
              </Popover>
            </FormRow>
            <FormRow layout="vertical" label="Icons">
              <div class="flex flex-wrap gap-3">
                <span
                  v-for="name in iconNames"
                  :key="name"
                  class="inline-flex items-center gap-1.5 rounded border border-(--fui-border-soft) px-2 py-1 text-[12px]"
                >
                  <Icon :name="name" class-name="size-4 text-(--fui-interactive)" />
                  {{ name }}
                </span>
              </div>
            </FormRow>
            <FormRow layout="vertical" label="Textarea">
              <div class="w-full max-w-[520px]">
                <Textarea
                  :rows="4"
                  :value="data.expression"
                  @change="update({ expression: $event })"
                  description="JavaScript expression or template."
                />
              </div>
            </FormRow>
            <FormRow layout="vertical" label="Input Group">
              <div class="w-full max-w-[520px]">
                <InputGroup
                  prefix="msg."
                  :value="data.property"
                  @change="update({ property: $event })"
                />
              </div>
            </FormRow>
            <FormRow layout="vertical" label="Tabs">
              <Tabs
                defaultValue="general"
                :items="[
                  { id: 'general', label: 'General', content: 'General tab content' },
                  { id: 'security', label: 'Security', content: 'Security settings' },
                  { id: 'advanced', label: 'Advanced', content: 'Advanced options' },
                ]"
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
                <Button @click="dialogOpen = true">Open Dialog</Button>
                <Button @click="drawerOpen = true">Open Drawer</Button>
              </div>
            </FormRow>
          </div>
        </div>
      </div>

      <footer
        v-if="!embedded"
        class="flex items-center justify-end gap-2 border-t border-(--fui-border-soft) bg-(--fui-surface-soft) px-4 py-3"
      >
        <span aria-live="polite" class="mr-auto text-[12px] text-(--fui-interactive)">
          {{ saved ? 'Changes saved' : '' }}
        </span>
        <button
          type="button"
          @click="update(snapshot)"
          class="h-(--fui-button-height) rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface) px-4 text-[13px] hover:bg-(--fui-surface-hover)"
        >
          Cancel
        </button>
        <button
          type="button"
          @click="
            snapshot = data;
            saved = true
          "
          class="h-(--fui-button-height) rounded-(--fui-radius) border border-(--fui-accent-hover) bg-(--fui-accent) px-4 text-[13px] text-white hover:bg-(--fui-accent-hover)"
        >
          Done
        </button>
      </footer>
    </section>
    <Dialog :open="dialogOpen" title="Configure server" @close="dialogOpen = false"
      ><template #footer>
        <Button @click="dialogOpen = false">Cancel</Button>
        <Button variant="primary" @click="dialogOpen = false"> Save </Button>
      </template>
      <div class="space-y-4">
        <FormRow layout="vertical" label="Server">
          <TextInput defaultValue="localhost" />
        </FormRow>
        <FormRow layout="vertical" label="Port">
          <InputNumber :defaultValue="1880" :min="1" :max="65535" />
        </FormRow>
      </div>
    </Dialog>
    <Drawer :open="drawerOpen" title="Node configuration" @close="drawerOpen = false"
      ><template #footer>
        <Button @click="drawerOpen = false">Cancel</Button>
        <Button variant="primary" @click="drawerOpen = false"> Done </Button>
      </template>
      <div class="space-y-4">
        <FormRow layout="vertical" label="Name">
          <TextInput defaultValue="HTTP Request" />
        </FormRow>
        <FormRow layout="vertical" label="URL">
          <TextInput defaultValue="https://example.com" />
        </FormRow>
        <FormRow layout="vertical" label="Description">
          <Textarea :rows="4" placeholder="Add a description" />
        </FormRow>
      </div>
    </Drawer>
  </main>
</template>
