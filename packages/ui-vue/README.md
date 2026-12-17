# Vue editor controls

This private workspace contains Vue 3.5 SFCs. In the gallery, import the theme once,
load UnoCSS with the Flowup preset, and place controls under `data-fui-root`.

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { FormRow, TextInput, Switch } from '@flowup-internal/ui-vue'
import '@flowup-internal/ui-vue/theme.css'

const name = shallowRef('')
const enabled = shallowRef(true)
</script>

<template>
  <section data-fui-root>
    <FormRow label="Name" layout="vertical" html-for="node-name">
      <TextInput id="node-name" v-model:value="name" clearable />
    </FormRow>
    <Switch v-model:checked="enabled" label="Enabled" />
  </section>
</template>
```

Omit the binding and pass `defaultValue` or `defaultChecked` for local state.
`@change` receives the new value. Select a binding mode when mounting the component.

For source copies, use `registry.json` to find component files and recursively include
their component dependencies. Preserve the relative paths under `src/`, copying
`core/` from ui-core and `browser/` and the theme from ui-browser.
Regenerate the catalog with `pnpm --filter @flowup-internal/ui-vue catalog`.

## Showcase

From the repository root, run `pnpm showcase:vue` for the standalone demo or
`pnpm --filter framework-gallery dev` for the Node-RED **Vue Showcase** node.
The standalone example keeps its last saved snapshot in memory.

Use `v-model:items` with the editable list and its default scoped slot
`{ item, index, onChange }`. Use `v-model:open` for overlays and the
`footer` slot for dialog and drawer actions. TypedInput supports both
`v-model:type` and `v-model:value`. Select option values retain their original
string, number or boolean types. Import `@floating-ui/dom` as a dependency
when copying controls that list it in the registry.
