<script setup lang="ts">
import type { TypedInputProps } from './types'
import { computed } from 'vue'
import { typePicker, typeField, typeEdit } from '../browser/editor-styles'
import {
  convertValue,
  formatJson,
  typeOptions,
  type TypedInputType,
  type TypedInputValue,
} from '../core/typed-input'
import { Select } from '../select'
import { TextInput } from '../input'
import { InputNumber } from '../input-number'
import { Icon } from '../icons'
import { useField } from '../shared/value'
declare const RED: import('node-red').EditorRED
const native = typeof RED !== 'undefined'
const props = withDefaults(defineProps<TypedInputProps>(), { defaultValue: '' })
const emit = defineEmits<{ 'update:value': [TypedInputValue]; 'update:type': [TypedInputType] }>()
const { current: kind, change: setKind } = useField<TypedInputType>(
  'type',
  () => props.type,
  props.defaultType,
  'str',
  next => emit('update:type', next),
)
const { current, change } = useField<TypedInputValue>(
  'value',
  () => props.value,
  props.defaultValue,
  null,
  next => emit('update:value', next),
)
const options = computed(() =>
  typeOptions.filter(o => !props.types || props.types.includes(o.value)),
)
const active = computed(() => typeOptions.find(o => o.value === kind.value))
function update(value: TypedInputValue, next = kind.value) {
  change(value)
  props.onChange?.(value, next)
}
function select(next: TypedInputType) {
  setKind(next)
  update(convertValue(current.value, next), next)
}
function edit() {
  const json = kind.value === 'json'
  const value = json
    ? formatJson(String(current.value), 4)
    : String(current.value).replaceAll('\t', '\n')
  function complete(text: string) {
    update(json ? formatJson(text) : text.replaceAll('\n', '\t'))
  }
  if (typeof RED === 'undefined') {
    const result = window.prompt(json ? 'Edit JSON' : 'Edit expression', value)
    if (result !== null) complete(result)
  } else if (json)
    RED.editor.editJSON({ value, complete: result => complete(String(result ?? '')) })
  else
    (
      RED.editor as typeof RED.editor & {
        editExpression: (config: {
          value: string
          focus: boolean
          complete: typeof complete
        }) => void
      }
    ).editExpression({ value, focus: true, complete })
}
</script>
<template>
  <div class="flex w-full min-w-0 items-stretch" :data-fui-status="status">
    <div :class="typePicker">
      <Select
        :options="options"
        :value="kind"
        :disabled="disabled"
        :popup-min-width="150"
        @change="select($event as TypedInputType)"
      >
        <template #value>
          <i v-if="native && kind === 'date'" class="fa fa-clock-o" aria-hidden="true" />
          <img
            v-else-if="native && active?.icon"
            :src="`red/images/typedInput/${active.icon}.svg`"
            alt=""
            class="size-4 object-contain"
          />
          <span v-else class="text-[11px]">{{
            active?.prefix ?? (kind === 'date' ? '◷' : active?.icon)
          }}</span>
        </template>
      </Select>
    </div>
    <div :class="typeField">
      <InputNumber
        v-if="kind === 'num'"
        :id="id"
        :value="convertValue(current, 'num')"
        :disabled="disabled"
        :status="status"
        :placeholder="placeholder"
        @change="update($event)"
      />
      <Select
        v-else-if="kind === 'bool'"
        :id="id"
        :options="[
          { value: true, label: 'true' },
          { value: false, label: 'false' },
        ]"
        :value="convertValue(current, 'bool')"
        :disabled="disabled"
        :status="status"
        @change="update($event)"
      />
      <TextInput
        v-else
        :id="id"
        :value="kind === 'date' ? 'timestamp' : String(current ?? '')"
        :disabled="disabled || kind === 'date'"
        :placeholder="placeholder"
        :status="status"
        @change="update($event)"
      />
      <button
        v-if="kind === 'json' || kind === 'jsonata'"
        type="button"
        :disabled="disabled"
        :class="typeEdit"
        aria-label="Edit"
        @click="edit"
      >
        <Icon name="edit" />
      </button>
    </div>
  </div>
</template>
