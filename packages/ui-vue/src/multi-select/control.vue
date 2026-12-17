<script setup lang="ts" generic="O extends SelectOption">
import Popup from '../select/Popup.vue'
import { computed } from 'vue'
import { toggleValue, filterOptions, type SelectOption } from '../core/option'
import * as styles from '../browser/select-styles'
import type { MultiSelectProps } from '../core/multi-select'
import { useField } from '../shared/value'
const props = withDefaults(
  defineProps<MultiSelectProps<O> & { mountTo?: HTMLElement | string }>(),
  {
    clearable: true,
  },
)
const emit = defineEmits<{ 'update:value': [next: O['value'][]] }>()
const { current, change } = useField<O['value'][]>(
  'value',
  () => props.value,
  props.defaultValue,
  [],
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)

const tags = computed(() =>
  current.value.map(
    value =>
      props.options.find(o => o.value === value) ?? {
        value,
        label: String(value),
        disabled: false,
      },
  ),
)
function toggle(value: O['value']) {
  change(toggleValue(current.value, value))
}
</script>
<template>
  <Popup
    :config="props"
    search
    multiple
    :label="tags.map(t => t.label).join(', ')"
    :clearable="clearable && !!tags.length"
    @clear="
      change([]);
      onClear?.()
    "
  >
    <template #label
      ><span
        v-for="tag in tags"
        :key="typeof tag.value + String(tag.value)"
        :class="styles.multiTag"
        >{{ tag.label
        }}<span
          v-if="!tag.disabled && !disabled"
          :class="styles.removeTag"
          @click.stop="toggle(tag.value)"
          >×</span
        ></span
      ></template
    >
    <template #default="{ query }"
      ><div :class="styles.multiSummary">
        {{ selectedCountText?.(current.length) ?? current.length + ' selected' }}
      </div>
      <button
        v-for="o in filterOptions(options, query)"
        :key="typeof o.value + String(o.value)"
        type="button"
        role="option"
        :aria-selected="current.includes(o.value)"
        :class="styles.optionClass"
        :disabled="o.disabled"
        @click="toggle(o.value)"
      >
        <span class="w-5">{{ current.includes(o.value) ? '✓' : '' }}</span
        ><slot name="option" :option="o" :selected="current.includes(o.value)">{{ o.label }}</slot>
      </button>
      <div v-if="!filterOptions(options, query).length" class="p-3">
        {{ emptyLabel ?? 'No options' }}
      </div></template
    ></Popup
  >
</template>
