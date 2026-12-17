<script setup lang="ts">
import type { ButtonProps } from './types'
import { buttonBase, variants } from '../browser/action-styles'
defineProps<ButtonProps>()
</script>
<template>
  <button type="button" :class="[buttonBase, variants[variant ?? 'default']]"><slot /></button>
</template>
