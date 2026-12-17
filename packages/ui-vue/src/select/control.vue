<script setup lang="ts" generic="O extends SelectOption">
import { computed } from 'vue'
import Popup from './Popup.vue'
import { filterOptions, type SelectOption } from '../core/option'
import { optionClass } from '../browser/select-styles'
import type { SelectProps } from './types'
import { useField } from '../shared/value'
const props = withDefaults(defineProps<SelectProps<O>>(), { defaultValue: null })
const emit = defineEmits<{ 'update:value': [next: O['value'] | null] }>()
const { current, change } = useField<O['value'] | null>(
  'value',
  () => props.value,
  props.defaultValue,
  null,
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)

const selected = computed(() => props.options.find(o => o.value === current.value))
function clear() {
  change(null)
  props.onClear?.()
}
</script>
<template>
  <Popup
    :config="props"
    :search="search"
    :label="selected?.label ?? valueLabel"
    :clearable="clearable && current !== null"
    @clear="clear"
    @query="onQuery?.($event)"
    @visible="onVisible?.($event)"
  >
    <template v-if="selected" #label
      ><slot v-if="selected" name="value" :option="selected">{{ selected.label }}</slot></template
    >
    <template #default="{ query, close }">
      <slot v-if="failed" name="error" />
      <template v-else>
        <button
          v-for="option in filterOptions(options, remote ? '' : query)"
          :key="typeof option.value + String(option.value)"
          role="option"
          type="button"
          :aria-selected="option.value === current"
          :disabled="option.disabled"
          :class="[optionClass, option.value === current && 'bg-(--fui-surface-selected)']"
          @click="
            change(option.value);
            onSelect?.(option);
            close()
          "
        >
          <slot name="option" :option="option" :selected="current === option.value">{{
            option.label
          }}</slot>
        </button>
        <div v-if="!filterOptions(options, remote ? '' : query).length" class="p-3 text-[13px]">
          {{ emptyLabel ?? 'No options' }}
        </div>
      </template></template
    ></Popup
  >
</template>
