<script setup lang="ts">
import { ComponentShowcase } from '@flowup-internal/ui-vue/showcase'
import { useData } from './hydrate'

const { settings } = useData().refs
</script>

<template>
  <ComponentShowcase embedded :initial="settings" @change="settings = $event" />
</template>
