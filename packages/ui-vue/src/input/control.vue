<script setup lang="ts">
import { textField, clearText } from '../browser/input-styles'
import { Icon } from '../icons'
import type { TextInputProps } from '../core/text'
import { useField } from '../shared/value'
defineOptions({ inheritAttrs: false })
const props = defineProps<TextInputProps>()
const emit = defineEmits<{ 'update:value': [next: string] }>()
const { current, change } = useField<string>(
  'value',
  () => props.value,
  props.defaultValue,
  '',
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)
function onInput(event: Event) {
  const el = event.currentTarget as HTMLInputElement | HTMLTextAreaElement
  change(el.value, el)
}
</script>
<template>
  <div class="group relative w-full max-w-full min-w-0">
    <input
      v-bind="$attrs"
      type="text"
      :id="id"
      :value="current"
      :disabled="disabled"
      :placeholder="placeholder"
      :data-fui-status="status"
      :class="textField"
      @input="onInput"
    />
    <button
      v-if="clearable && current && !disabled && $attrs.readonly == null"
      type="button"
      :aria-label="clearLabel ?? 'Clear value'"
      :class="clearText"
      @click="
        change('');
        onClear?.()
      "
    >
      <Icon name="close" class-name="size-3.5" />
    </button>
    <p v-if="description" class="mt-1 mb-0 text-[12px] text-(--fui-text-subtle)">
      {{ description }}
    </p>
  </div>
</template>
