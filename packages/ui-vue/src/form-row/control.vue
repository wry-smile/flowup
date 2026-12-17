<script setup lang="ts">
import type { FormRowProps } from './types'
defineProps<FormRowProps>()
</script>
<template>
  <div
    class="w-full min-w-0"
    :class="
      layout === 'vertical'
        ? 'flex flex-col gap-1'
        : 'grid grid-cols-[140px_minmax(0,1fr)] items-start gap-3 max-sm:grid-cols-[100px_minmax(0,1fr)]'
    "
  >
    <component
      :is="htmlFor ? 'label' : 'div'"
      :for="htmlFor"
      class="text-[13px] font-medium text-(--fui-text-muted)"
      :class="[
        labelClass,
        layout === 'vertical' ? 'min-h-0' : 'flex min-h-(--fui-control-height) items-center',
      ]"
    >
      <span
        >{{ label
        }}<span v-if="required" class="ml-1 text-(--fui-danger)" aria-hidden="true">*</span></span
      >
    </component>
    <div class="w-full min-w-0">
      <slot />
      <div v-if="error" role="alert" class="mt-1 text-xs text-(--fui-danger)">{{ error }}</div>
    </div>
  </div>
</template>
