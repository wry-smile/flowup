<script setup lang="ts">
import type { TabsProps } from './types'
import { tabList, tabButton, tabPanel } from '../browser/action-styles'
import { useField } from '../shared/value'
const props = defineProps<TabsProps>()
const emit = defineEmits<{ 'update:value': [next: string] }>()
const { current, change } = useField<string>(
  'value',
  () => props.value,
  props.defaultValue,
  props.items[0]?.id ?? '',
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)
</script>
<template>
  <div class="w-full" :class="className">
    <div role="tablist" :class="tabList">
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        role="tab"
        :aria-selected="current === item.id"
        :class="[
          tabButton,
          current === item.id
            ? 'z-1 border-b-2 border-(--fui-border) border-b-white bg-(--fui-surface) font-semibold text-(--fui-accent)'
            : 'border-transparent text-(--fui-text-muted) hover:bg-(--fui-surface-soft)',
        ]"
        @click="change(item.id)"
      >
        {{ item.label }}
      </button>
    </div>
    <div role="tabpanel" :class="tabPanel">
      <slot :name="current">{{ items.find(item => item.id === current)?.content }}</slot>
    </div>
  </div>
</template>
