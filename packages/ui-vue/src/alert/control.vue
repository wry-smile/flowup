<script setup lang="ts">
import type { AlertProps } from './types'
defineProps<AlertProps>()
</script>
<template>
  <div
    role="status"
    :data-fui-tone="status ?? 'info'"
    class="rounded-(--fui-radius) border px-3 py-2 text-[12px]"
    :class="className"
  >
    <slot />
  </div>
</template>
