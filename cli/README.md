# Flowup CLI

Flowup is a CLI for scaffolding and building Node-RED nodes and plugins with a Vite-based workflow.
It requires Node.js `>=22.12.0`.

Solid projects use Solid 2, `@solidjs/web` for rendering and JSX types, and `@solidjs/vite-plugin` for compilation. Set `jsxImportSource` to `@solidjs/web` in Solid TSX projects.

## Quick start

For Flowup 3 release candidates, use the `next` tag after publication. Run these commands outside the Flowup repository.

```sh
pnpm dlx @wry-smile/flowup@next gen --type node --name hello-flow --framework vue --locales en-US --unocss --non-interactive
cd hello-flow
pnpm install
pnpm dev
```

Open the preview URL printed by the CLI. Find the node under **function**, drag it onto the canvas and double-click it. Edit `client/App.vue` to customize the form and `runtime/index.ts` to change message handling. Use `--framework solid` for a TSX editor in `client/App.tsx`. React is currently a gallery example only.

Stop the preview and run `pnpm build`. To try the module in an existing Node-RED installation, run `npm install /absolute/path/to/hello-flow/dist` from its user directory, then restart Node-RED. For a plugin, use `--type plugin` with a different package name.

## Commands

### `flowup gen`

Run `flowup gen` to choose a single-entry or multi-entry package interactively. The multi-entry wizard can add several child entries immediately. In an existing multi-entry package, `flowup gen` opens the add-entry wizard.

```bash
flowup gen --type node --name my-special-node
```

Options:

- `--type <node|plugin>`
- `--name <kebab-case>`
- `--locales <csv>`
- `--framework <vue|solid>`
- `--unocss [bool]` for scoped UnoCSS in framework templates
- `--non-interactive`

If required options are missing, Flowup switches to interactive prompts.

For a Vue node with scoped atomic CSS:

```bash
flowup gen --type node --name my-node --framework vue --locales en-US --unocss --non-interactive
```

The same options work for a plugin or with `--framework solid`. The generated
framework clients mount inside a `data-flowup-scope` container. `--unocss` sets
`UnoCSS({ presets: [presetFlowupWind4({ scope })] })` in the plugins returned by `vite.editor`. The generated package owns the `unocss` dependency, so you can choose a compatible version.
The preset needs `scope` explicitly because UnoCSS creates presets before Flowup resolves `defineConfig`.

To generate several nodes or plugins in one package:

```bash
flowup gen package my-package
cd my-package
flowup gen add node sensor --framework vue --unocss
flowup gen add plugin dashboard
pnpm install && pnpm build
```

By default, multi-entry packages build each child node set or plugin as a complete module under `dist/<entry>/`. Point `nodesDir` at the collection's `dist/` directory; Node-RED discovers the child modules there. See [Multi-entry packages](#multi-entry-packages).

`flowup gen package` prompts for a package name and offers to add child entries. `flowup gen add` prompts for entry type, name, framework, UnoCSS, and locales. Fully specified commands above remain non-interactive.

### Optional Solid editor components

Browse the [Solid editor components](https://github.com/wry-smile/flowup/tree/main/packages/ui-solid) and the [flowup-components skill](https://github.com/wry-smile/flowup/blob/main/cli/skills/flowup-components/SKILL.md). Copy selected sources and their dependencies into `client/ui/`. These components use Solid 2 and scoped UnoCSS. Import `./ui/theme.css` once and add `data-fui-root` to your scoped editor root.

In a multi-entry package, keep shared controls in `components/` and import them by relative path from each Solid entry. The CLI ships the skill. Component files are maintained in the repository and copied files belong to your project.

### Multi-entry packages

```text
iot/
  flowup.config.ts
  package.json
  entries/
    sensor/
      runtime/index.ts
      client/index.ts
      client/editor.html
    dashboard/
      runtime/index.ts
      client/index.ts
      client/editor.html
  components/  # optional shared Solid controls
  shared/
```

Run `flowup gen add` inside the project to create a module. This updates the generated config and dependencies. For a customized config, Flowup prints suggested edits and keeps your changes. Run `pnpm install` after adding frameworks. The aliases `@`, `@shared`, `@runtime-shared` and `@client-shared` point to the project and shared source directories. See [Configuration](#configuration) for the entry format.

### `flowup inspect`

Run `flowup inspect` to see each configured module, its Node-RED registration name, source files and output paths. Use `--json` for scripts. This command loads the config and checks output safety without compiling or writing files.

```bash
flowup inspect --entry sensor --json
flowup build --entry sensor,dashboard
flowup dev --entry sensor
```

All three commands accept `--entry` with one or more comma-separated entry keys. Unknown names stop the command. Selected builds replace the chosen modules together. Flowup requests copy-on-write clones for unchanged files and falls back to ordinary copies when the filesystem lacks clone support. Use a full build after removing entries or changing their output layout to clear stale modules. A selected preview loads only the chosen project modules and still watches shared sources.

### `flowup build`

Run `flowup build` for the complete project. Flowup stages all runtime and editor builds under `.flowup/tmp` and replaces the output after all modules succeed. Each module contains CommonJS runtime code and an editor HTML file. Runtime dependencies are bundled by default.

Editor scripts and CSS are inline by default. With `clientAssets: 'external'`, standalone modules load generated files from `resources/flowup-editor/`. Nested modules use `resources/<entry>/` inside their own output.

- `--cwd <path>` sets the starting directory for config discovery.
- `--config <path>` selects a config relative to that directory.
- `--mode runtime` and `--mode editor` build only one side into `.flowup/runtime/` and `.flowup/editor/` respectively. Both leave the full output untouched.

### `flowup dev`

Build the current package, then start a Node-RED editor with `nodesDir` set to
the selected module directories under `outDir` (default `dist/`). Flowup also detects external builds that replace this directory. Flowup watches the package for changes,
rebuilds affected entries, and restarts Node-RED when the output or preview settings change. The preview runs
until you stop the command.
Generated node and plugin packages include a `dev` script and a Node-RED
development dependency.

```bash
pnpm dev
# or: flowup dev --cwd examples/my-node
```

Each changed entry rebuilds both its runtime and editor. Flowup also rebuilds active entries that import the changed file through Vite, even if the file belongs to an unselected entry. An unrelated edit in an unselected entry leaves the running preview untouched.

Changes to the project config, `package.json`, or shared files outside entry roots rebuild every selected entry. After a failed build, the next change retries the entire selection. Keep files that plugins read directly outside individual entry roots when multiple entries depend on them. Such reads may be invisible to the Vite module graph.

Flowup loads a temporary Node-RED plugin in development. When the new server is listening, the editor receives a revision over its existing WebSocket connection. Reconnecting to the same revision does nothing. Use `--open` to launch the browser once, or `--no-reload` to disable refreshes and prompts.

By default Flowup reloads immediately, including while a node drawer is open. It reopens the same node and restores the drawer scroll position when the node still exists in the same flow. **Unsaved form edits are discarded.** Node-RED may still ask before leaving a flow with undeployed changes. Use `dev.reload: 'prompt'` to choose when to reload. Flowup never deploys flows or stores form values. Only node identity, location and scroll offsets are kept briefly in session storage for restoration.

In an interactive terminal, press `r` to restart, `b` to rebuild the selected entries, `o` to open the ready editor, `c` to clear, `h` for help or `q` to quit. If Node-RED exits unexpectedly the watcher stays active. Fix the cause and press `r` or save a source file.

Configure the preview in `flowup.config.ts`:

```ts
import { defineConfig } from '@wry-smile/flowup'

export default defineConfig({
  scope: 'my-node',
  entries: { 'my-node': { type: 'node', root: '.', output: 'my-node', nodeRedName: 'my-node' } },
  dev: {
    reload: 'auto', // 'prompt' or false
    restoreEditor: true,
    open: false,
  },
  nodeRed: {
    port: 1880,
    host: '127.0.0.1',
    userDir: '.flowup/node-red',
    // settingsFile: 'node-red/settings.cjs',
    // flowsFile: 'flows.json',
    // safe: true,
  },
})
```

`userDir` defaults to `.flowup/node-red` under the package root, keeping
preview flows separate from your normal Node-RED data. `settingsFile` resolves
relative to the config file; `userDir` resolves relative to the package root.
Flowup gives the preview `userDir` a CommonJS `package.json` when it has none,
so Node-RED's generated `settings.js` also works inside a package with
`"type": "module"`. An existing `userDir/package.json` is preserved; its
`type` must not be `module`.
When a custom settings file is inside an ESM package, use a `.cjs` extension.
Flowup overrides `nodesDir` in custom settings with the module directories from the current build. Install `node-red` as a development dependency for preview. `--cwd` and `--config` use the same path rules as `build`.
Node-RED's process working directory is the package root. Flowup excludes
the build output, the configured `userDir`, `.flowup/`, `node_modules/`, and test directories from watching, using 500 ms polling.
Changes within 250 ms are combined; builds run serially, and Node-RED restarts
once after the final successful build. On a build failure, the current preview
continues running. Changing the configured package root requires restarting
`flowup dev`.

## Configuration

Declare every module in the flat `entries` map in `flowup.config.ts`. Each key is a unique kebab-case name. Use `type` to select the Node-RED registration field. Source package mappings do not select entries.

```ts
import { defineConfig } from '@wry-smile/flowup'

export default defineConfig({
  scope: 'iot',
  entries: {
    sensor: { type: 'node' },
    dashboard: { type: 'plugin' },
  },
})
```

The project root defaults to the config directory. The default entry root is `entries/<name>/`. Paths for `runtime`, `client`, `template` and `assets` resolve from the entry root. Each module uses `runtime/index.ts`, `client/index.ts` (or `index.tsx`), `client/editor.html`, and optional `icons/`, `resources/` and `locales/` directories.

The default `output` is `<name>/<name>` relative to the project `outDir` (default `dist`). The last segment is the filename without extension. Each module owns its directory. Two modules cannot share a directory or use nested output directories. A full build replaces the whole output, so reserve it for generated files inside the project.

For example, `sensor` above produces `dist/sensor/sensor.js`, `sensor.html` and `package.json` in the same directory, even before adding a second module. Its module name is the source package name plus `-sensor`. The Node-RED set name defaults to the entry key `sensor`. Use `nodeRedName` to override it. For a source package named `iot`, Flowup injects `iot-sensor/sensor` into the editor bundle. Generated multi-entry projects use the entry name as the top-level key in `entries/sensor/locales/{locale}/messages.json`. Generated node types and plugin IDs default to the entry directory name. Choose distinct names across installed projects. Multiple node types in one entry share the same set namespace.

```ts
import { createClientI18n, resourceUrl } from '@wry-smile/flowup/client'

import { NODE_I18N_ROOT } from '../constant'

const $t = createClientI18n(RED, NODE_I18N_ROOT)
const label = $t('label.name')
const badge = resourceUrl('badge.svg')
```

Use `flowup inspect --json` to see each entry's `i18nNamespace` and `resourceBase`. Both helpers require a Flowup editor build.

### Inline translations in VS Code

Install [x18n](https://marketplace.visualstudio.com/items?itemName=antfu.x18n) and run `x18n: Set Display Locale` to select a generated locale such as `zh-CN`. Move the cursor off a translation call to see its value in place.

`flowup gen` writes `x18n.config.ts` beside each entry's `locales/` directory. The config maps literal `$t('label.name')` calls in `client/` to the node or plugin root in the original JSON. Each entry has its own translations, even when several entries use the same key. No x18n runtime dependency is required.

Install the project's dependencies before opening the config. The adapter ships with Flowup and requires no separate x18n package. For an existing entry, replace its old `x18n.config.mjs` with `x18n.config.ts` next to `locales/`:

```ts
import { defineX18nConfig } from '@wry-smile/flowup/x18n'
import { NODE_I18N_ROOT } from './constant/index'

export default defineX18nConfig({
  root: NODE_I18N_ROOT,
  sourceLocale: 'en-US',
  filename: 'messages.json',
})
```

Keep registration names (`NODE_NAME`), style scopes (`NODE_SCOPE`) and locale roots (`NODE_I18N_ROOT`) in `constant/index.ts`. Plugins use the corresponding `PLUGIN_*` constants. Pass the same locale root to x18n and `createClientI18n`. The defaults are `en-US`, `<root>.json` and `$t`. Use literal keys like `$t('label.name')` so x18n can resolve each translation. If the workspace already has a root x18n config, include the entry projects there or open the entry folder separately.

In multi-entry projects, place each config at `entries/<entry>/x18n.config.ts`. When several node types share one JSON file, set `filename` and pass a function as `root` to select the message root from the entry-relative source path. A shared source file has a single display root even if different nodes render it at runtime.

### Build a collection

Set `package.mode` to `'collection'` to publish all entries together. The default is `'independent'`.

```ts
export default defineConfig({
  scope: 'sensor-kit',
  package: { mode: 'collection' },
  clientAssets: 'external',
  entries: {
    sensor: { type: 'node' },
    dashboard: { type: 'plugin' },
  },
})
```

Pack `dist/` or set Node-RED's `nodesDir` to that directory. The shared `dist/package.json` uses the source package name. Its `node-red.nodes` and `node-red.plugins` maps point to each entry's runtime. HTML, locales and icons stay beside the runtime. Give icons unique filenames within a collection because Node-RED looks them up by package and filename.

With a package named `sensor-kit`, the sensor namespace is `sensor-kit/sensor`. The editor loads files under `resources/sensor-kit/sensor/` from `dist/resources/sensor/`. A selected build keeps previously built siblings. On a clean output only selected entries are registered. Run a full build when switching modes or before publishing.

### Standalone layout

For a standalone module with sources at the project root and output directly in `dist/`, use the following config. This layout uses the source package name and reserves the entire output directory for this module.

```ts
import { defineConfig } from '@wry-smile/flowup'

const scope = 'my-node'
export default defineConfig({
  scope,
  entries: {
    [scope]: { type: 'node', root: '.', output: scope, nodeRedName: scope },
  },
})
```

### Vite options and parallel builds

Both the project and each entry accept `vite.shared`, `vite.runtime` and `vite.editor`. Flowup merges project shared options, project phase options, entry shared options and entry phase options in that order using Vite's `mergeConfig`. Later scalar values win and plugins accumulate. Flowup controls the input, output directory, format and code splitting.

Use an object for static options. For plugins, use a factory that creates new instances on each call. It receives `{ name, type, mode, root, entryRoot }`. The mode is `runtime` or `editor`.

```ts
import { defineConfig } from '@wry-smile/flowup'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  scope: 'demo',
  concurrency: 2,
  vite: {
    shared: { build: { sourcemap: true } },
    runtime: ({ name }) => ({ define: { MODULE_NAME: JSON.stringify(name) } }),
  },
  entries: {
    sensor: { type: 'node' },
    panel: {
      type: 'plugin',
      clientAssets: 'external',
      vite: { editor: () => ({ plugins: [vue()] }) },
    },
  },
})
```

`flowup build` and `flowup dev` build up to two entries at a time by default. Set a positive integer in `concurrency` or override it with `--concurrency 1` for serial builds. Each entry builds runtime before editor. On failure Flowup stops starting entries, waits for active builds and discards staged output.

### Scoped UnoCSS

Each generated framework editor imports `virtual:uno.css` when UnoCSS is selected. Each editor builds independently. The production editor build uses Vite's minification defaults. Framework apps mount under
`data-flowup-scope="my-node"`. The Flowup Wind4 preset prefixes generated
utility selectors with that scope, limits its reset and theme variables to the
container, and gives generated `@property` registrations and animation
keyframes package-specific names. It does not require a separate PostCSS setup.

If a framework component teleports an overlay outside the editor container,
put the same attribute on the overlay root:

```html
<div data-flowup-scope="my-node">...</div>
```

Keep utility names statically discoverable in source, or add dynamic names to
the UnoCSS safelist. The preset covers its generated CSS; package-authored
global CSS, including `@font-face`, needs its own isolation strategy.
The Flowup preset also accepts CSS-variable utility names such as
`bg-(--fui-surface)`, `rounded-(--fui-radius)`, and
`hover:text-(--fui-accent)`. It converts them to Wind4 arbitrary values while
keeping the original class selectors and package scope.
For focused setup guidance, see the packaged
[Flowup UnoCSS skill](./skills/flowup-unocss/SKILL.md).

## Troubleshooting

- For missing modules, check `entries` in the selected config and the generated module's `package.json`.
- For resource errors, check the module name and the relative path under its generated `resources/`.
- For conflicting output directories, give every entry its own directory, for example `sensor/sensor` and `dashboard/dashboard`.

## Client SDK

`@wry-smile/flowup/client` exposes reusable helpers for Node-RED editor UIs:

- `createHydrateStore(...)`
- `createClientI18n(...)`

Framework-specific hydrate adapters are exported from isolated entry points:

- `@wry-smile/flowup/client/solid` (optional peers: `solid-js` and `@solidjs/web`)
- `@wry-smile/flowup/client/vue` (optional peer: `vue`)

Framework templates configure `unocss/vite` with `presetFlowupWind4({ scope })` and mount inside a
`data-flowup-scope` container. Flowup scopes the CSS using the package scope;
custom global CSS remains the package author's responsibility.

### Vue 3 node editors

Create a data definition in a shared module. Each edit provides a fresh draft to the Vue app. Use `state` for top-level `v-model` bindings or destructure `refs`. Replace arrays and objects to trigger updates.

```ts
// data.ts
import { defineData, type ValidationRules } from '@wry-smile/flowup/client/vue'

export const data = defineData({ name: '', quantity: 1 })
export const { useData } = data
export const rules: ValidationRules<typeof data.defaults> = {
  quantity: { validate: value => (value > 0 ? undefined : 'Enter a positive quantity.') },
}
```

```vue
<script setup lang="ts">
import { createFields } from '@wry-smile/flowup/client/vue'
import { rules, useData } from './data'

const draft = useData()
const { quantity } = createFields(draft, rules)
</script>

<template>
  <input v-model="draft.state.name" />
  <input v-model.number="draft.state.quantity" type="number" />
  <span v-if="quantity.error()" role="alert">{{ quantity.error() }}</span>
</template>
```

Import `defineEditor` from `@wry-smile/flowup/client/vue` and spread `defineEditor({ data, rules, component: App })` into the node registration. The default target is `#dialog-form .flowup-vue-root`. Vue and Solid share the same lifecycle hooks and native validation behavior. Omit `createFields` to skip inline hints.

### Solid 2 node editors

Define the persisted properties once. Each edit gets its own draft. Any descendant of the editor component can call `useData()` during setup.

```tsx
import { defineData, defineEditor } from '@wry-smile/flowup/client/solid'

const data = defineData({ name: '', quantity: 1 })
const { useData } = data

function App() {
  const { state, set } = useData()
  return <input value={state.name} onInput={e => set('name', e.currentTarget.value)} />
}

RED.nodes.registerType('counter', {
  category: 'function',
  ...defineEditor({ data, component: App }),
})
```

The default mount selector is `#dialog-form .flowup-solid-root`. Pass `target` to override it. Reserve `node-input-*` IDs for controls managed by Node-RED.

- Declare all persisted properties in the defaults. Use JSON-compatible values and replace edited objects or arrays. The hook also provides signal pairs in `refs`, batch updates via `patch`, and a cloned snapshot via `getSnapshot()`.
- Done writes the declared properties even when invalid. Cancel discards the draft. Optional hooks run after loading (`prepare`), after writing (`save`) or on cancellation (`cancel`). The session's `signal` aborts on close or replacement.
- Plugins can use `createSolidHydrateStore(data.defaults)` and wrap their view in `<data.Provider value={store}>`.

#### Optional validation hints

Pass `rules` to `defineEditor({ data, component: App, rules })` to generate Node-RED's native property validators. Node-RED handles invalid configuration warnings at deploy time. To also show inline feedback, reuse the same rules in a component.

```tsx
import { createFields, type ValidationRules } from '@wry-smile/flowup/client/solid'

const rules: ValidationRules<typeof data.defaults> = {
  quantity: {
    required: true,
    validate: value =>
      Number.isInteger(value) && value > 0 ? undefined : 'Enter a positive integer.',
  },
}

function Quantity() {
  const { quantity } = createFields(useData(), rules)
  return (
    <label>
      Quantity
      <input
        type="number"
        value={quantity.value()}
        aria-invalid={!!quantity.error()}
        onInput={e => quantity.setValue(Number(e.currentTarget.value))}
      />
      <span role="alert">{quantity.error()}</span>
    </label>
  )
}
```

Validators are pure synchronous functions of `(value, values)`. Return a message for an invalid value or `undefined` for success. The component decides when to display the message.
