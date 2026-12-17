# Framework gallery

This multi-entry Node-RED package was generated with `flowup gen package` and
`flowup gen add`. It includes Vue, Solid and React component showcases.

| Entry | Framework |
| --- | --- |
| `entries/vue-node` | Vue |
| `entries/solid-node` | Solid |
| `entries/gallery-plugin` | Solid |
| `entries/react-node` | React 19 |

## Vue Showcase

Run `pnpm showcase:vue` from the workspace root to open the [Vue showcase](../../packages/ui-vue/examples/showcase/ComponentShowcase.vue).
For Node-RED, run `pnpm --filter framework-gallery dev` and open **Vue Showcase** in the function category.
Done saves the draft. Deploy and send a message to inspect `msg.payload.showcase`.

## React Showcase

Run `pnpm showcase:react` from the workspace root. The [React showcase](../../packages/ui-react/examples/showcase/index.tsx) follows the Solid form layout and uses the same options. Try the typed values, remote filter, removable tags, tree branches, and disabled controls. Done saves the draft in memory and Cancel restores the last saved values.

To try the same view inside Node-RED, run `pnpm --filter framework-gallery dev` and open the React Showcase node in the function category. Done saves the draft and Cancel discards it. Deploy and send a message to inspect the saved settings in `msg.payload`.

## Solid Showcase

Open Solid Showcase in Node-RED to explore the [shared Solid components](../../packages/ui-solid/examples/showcase/src/index.tsx).

## Gallery plugin

The Solid plugin demonstrates editor panels, lifecycle, localization, and overlays.

Browser helpers are shared through `client-shared/showcase.ts`. Runtime tracing
is shared through `runtime-shared/trace.ts`; it uses `nanoid` and `date-fns`,
installed as package dependencies. Each entry includes English and Chinese
Node-RED locale files and a resource badge.

```bash
pnpm install
pnpm build
pnpm dev
```

To add an entry, run `flowup gen add node name --framework vue --unocss`.
The generated `flowup.config.ts` keeps shared aliases and framework plugins in
one root configuration.
