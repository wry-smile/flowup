<script setup lang="ts">
import type { TagProps } from './types'
import { tagBase } from '../browser/action-styles'
defineProps<TagProps>()
</script>
<template>
  <span
    :data-fui-tone="variant === 'default' ? undefined : variant"
    :class="[
      tagBase,
      className,
      (!variant || variant === 'default') &&
        'border-(--fui-border-soft) bg-(--fui-surface-muted) text-(--fui-text-muted)',
    ]"
    ><slot
  /></span>
</template>
