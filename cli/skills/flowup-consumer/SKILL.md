---
name: flowup-consumer
description: Scaffold, configure, build and preview Node-RED modules with Flowup. Use for consumer projects only.
metadata:
  short-description: Build Node-RED packages with Flowup
---

# Flowup Consumer

Guide users through the existing `@wry-smile/flowup` workflow. Prefer the smallest command sequence that achieves the task, and do not invent unsupported CLI flags or config fields.

## Choose The Workflow

- Scaffold a package: `flowup gen`
- Inspect resolved modules with `flowup inspect --json`. Use `--entry sensor,panel` on inspect, build or dev to select entry keys.
- Build all declared entries with `flowup build`.
- Build and preview a single package in Node-RED: `flowup dev`
- Diagnose only one build half: `flowup build --mode runtime` or `flowup build --mode editor`

## Scaffold

Run the generator from the directory that should contain the new package:

```bash
flowup gen \
  --type node \
  --name my-node \
  --framework vue \
  --unocss \
  --non-interactive
```

Use a kebab-case name beginning with a letter. Valid examples include `my-node` and `sensor2`; path separators, `..`, uppercase letters, and an existing target directory are rejected.

Supported package types are `node` and `plugin`. Supported client frameworks are `vue` and `solid`. Both support scoped UnoCSS.

Run `flowup gen package my-package`, enter its directory and add modules with `flowup gen add node sensor` or `flowup gen add plugin dashboard`. Apply suggested edits manually if the config was customized. Install dependencies after adding a module.

For optional Solid controls, follow the [flowup-components skill](https://github.com/wry-smile/flowup/blob/main/cli/skills/flowup-components/SKILL.md) and consult the [Solid editor components](https://github.com/wry-smile/flowup/tree/main/packages/ui-solid). Reuse existing local controls before copying files.

## Scoped Framework Styles

Vue and Solid templates mount as ordinary framework apps. `--unocss` adds `unocss/vite` with the exported `presetFlowupWind4({ scope })` to the plugins returned by `vite.editor`; the generated package declares its own UnoCSS dependency. In generated multi-entry packages, `gen add` updates `flowup.config.ts` after every entry unless you have customized it. It also updates dependencies and prints `pnpm install`. Each UnoCSS client visibly imports `virtual:uno.css`. Solid children get their own `tsconfig.json` with `jsxImportSource`; run the generated `pnpm typecheck` script. Keep the mount root's `data-flowup-scope` value equal to the package scope. Add the same attribute to the root of any teleported overlay outside that container.

Each entry builds independently. Use `clientAssets` to select inline or external scripts and styles.

The preset scopes generated utilities, reset, and theme variables and namespaces generated `@property` names and animation keyframes. It does not isolate package-authored global CSS or `@font-face`; handle those explicitly if added. Avoid building utility names only through runtime string concatenation; use statically extractable classes or UnoCSS safelist entries.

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

The default `output` is `<name>/<name>` relative to the project `outDir` (default `dist`). The last segment is the filename without extension. Each module owns its directory. Two modules cannot share a directory or use nested output directories. Every build replaces the whole output, so reserve it for generated files inside the project.

For example, `sensor` above produces `dist/sensor/sensor.js`, `sensor.html` and `package.json` in the same directory, even before adding a second module. Its module name is the source package name plus `-sensor`. The Node-RED set name defaults to `sensor`. Use `nodeRedName` to override it. Import `createClientI18n` and `resourceUrl` from `@wry-smile/flowup/client`. Use the entry name for the root key in `locales/{locale}/messages.json`, `x18n.config.ts` and `createClientI18n(RED, NODE_I18N_ROOT)`. Flowup injects the set namespace and resource base for each editor build.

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

For a local preview, run `flowup dev` from the package root. It completes the build before launching Node-RED and sets `nodesDir` to the resolved module directories. Configure Node-RED through the top-level `nodeRed` field in `flowup.config.ts`: `port`, `host`, `userDir`, `settingsFile`, `flowsFile`, and `safe`. The default `userDir` is `.flowup/node-red` under the package root; `settingsFile` is relative to the config file. The package needs a `node-red` development dependency. The Node-RED process uses the package root as its working directory. Flowup watches source changes, combines events within 250 ms, runs builds serially, and restarts Node-RED once after the last successful build. A failed rebuild leaves the current preview running.
