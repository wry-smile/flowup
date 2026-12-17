<script setup lang="ts">
import { shallowRef } from 'vue'
import {
  numberWrapper,
  numberField,
  numberClear,
  stepUpButton,
  stepDownButton,
} from '../browser/number-styles'
import { normalizeNumber } from '../core/number'
import { Icon } from '../icons'
import type { InputNumberProps } from '../core/number'
import { useField } from '../shared/value'
const props = defineProps<InputNumberProps>()
const emit = defineEmits<{ 'update:value': [next: number | null] }>()
const { current, change } = useField<number | null>(
  'value',
  () => props.value,
  props.defaultValue,
  null,
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)
const input = shallowRef<HTMLInputElement>()
function update(direction = 0) {
  const el = input.value!
  if (direction > 0) el.stepUp()
  if (direction < 0) el.stepDown()
  change(normalizeNumber(el.valueAsNumber, props.precision), el)
}
</script>
<template>
  <div class="w-full">
    <div :data-fui-status="status" :class="numberWrapper">
      <input
        ref="input"
        :id="id"
        type="number"
        :value="current ?? ''"
        :placeholder="placeholder"
        :min="min"
        :max="max"
        :step="step ?? 10 ** -(precision ?? 0)"
        :disabled="disabled"
        :class="numberField"
        style="
          border: 0;
          border-radius: 0;
          box-shadow: none;
          outline: none;
          background: transparent;
        "
        @input="update()"
      />
      <button
        v-if="clearable && current !== null && !disabled"
        type="button"
        :class="numberClear"
        :aria-label="clearLabel ?? 'Clear value'"
        @click="
          change(null);
          onClear?.()
        "
      >
        <Icon name="close" class-name="size-3.5" />
      </button>
      <div class="flex w-[26px] shrink-0 flex-col border-l border-(--fui-border-soft)">
        <button
          type="button"
          :class="stepUpButton"
          :disabled="disabled"
          :aria-label="increaseLabel ?? 'Increase value'"
          @click="update(1)"
        >
          <Icon name="caret-up" class-name="size-2.5" />
        </button>
        <button
          type="button"
          :class="stepDownButton"
          :disabled="disabled"
          :aria-label="decreaseLabel ?? 'Decrease value'"
          @click="update(-1)"
        >
          <Icon name="caret-down" class-name="size-2.5" />
        </button>
      </div>
    </div>
    <div v-if="unit" class="mt-1 text-[12px] text-(--fui-text-subtle)">{{ unit }}</div>
  </div>
</template>
