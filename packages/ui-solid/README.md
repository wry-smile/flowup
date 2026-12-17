# Solid editor components for Flowup

Editable Solid 2 sources for Node-RED nodes and plugins. Start with the [catalog](./registry.json) or [browse the controls](./src). The [Flowup Components skill](../../cli/skills/flowup-components/SKILL.md) guides agents through the same workflow. The CLI ships the skill separately from these sources.

| Need                 | Source                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Node-RED controls    | [TypedInput](src/typed-input), [CodeEditor](src/code-editor), [EditableList](src/editable-list)                                      |
| Settings             | [FormRow](src/form-row), [TextInput](src/input), [InputNumber](src/input-number), [Switch](src/switch)                               |
| Options              | [Select](src/select), [SearchSelect](src/search-select), [TreeSelect](src/tree-select), [AsyncSearchSelect](src/async-search-select) |
| Actions and overlays | [Button](src/button), [Dialog](src/dialog), [Popover](src/popover), [Drawer](src/drawer)                                             |
| Usage examples       | [ComponentShowcase](examples/showcase/src/index.tsx)                                                                                      |

## Copy a button

Use a Solid 2 entry with scoped UnoCSS and the Flowup Wind4 preset. New projects can select `--framework solid --unocss`. Existing projects need `solid-js`, `@solidjs/web`, the Solid Vite plugin and UnoCSS. Keep the generated Node-RED types for controls that call the editor API.

1. Download the [button directory](src/button) and [theme.css](../ui-browser/src/theme.css) from one Git revision. Place them at `client/ui/button/` and `client/ui/theme.css` in a single-entry project. Preserve the nested `src/` directory.
2. Import the stylesheet once in `client/index.tsx` with `import './ui/theme.css'`. Keep `import 'virtual:uno.css'`.
3. Add `data-fui-root` to the existing element with `data-flowup-scope`. Keep its scope value. Set `data-fui-theme="dark"` on that element for dark mode. Override `--fui-*` variables on your own scoped root.
4. Use the local component in `client/App.tsx`. The generated starter has a numeric quantity field.

```tsx
import { Button } from './ui/button'
import { useData } from './hydrate'

export default function App() {
  const { state, set } = useData()
  return (
    <Button type="button" onClick={() => set('quantity', state.quantity + 1)}>
      Quantity {state.quantity}
    </Button>
  )
}
```

Run `pnpm typecheck` and `pnpm build`. Check the button in Node-RED and confirm Done saves the value and Cancel discards it.

## Copy more controls

Each catalog record lists its directory, relative files, named value exports, sibling components and direct external dependencies. Follow sibling dependencies recursively. For each visited record, copy every file in `shared` relative to `src/` once. For example, `src/shared/value.ts` belongs at `client/ui/shared/value.ts` alongside the component directories. Keep all sibling directories together. For example, TypedInput needs icons, input, input-number and select. Select uses `@floating-ui/dom`, so add it to the consuming project with `pnpm add -D @floating-ui/dom@^1.8.0`. Check [package.json](package.json) for versions. Use direct imports when copying a subset. The root index re-exports every control.

For a generated multi-entry project, put shared controls in `components/` beside `entries/`. From `entries/example/client/App.tsx` import `../../../components/button`. Import `../../../components/theme.css` once per consuming entry. Custom Vite configurations must include shared TSX in the Solid transform and UnoCSS extraction. Portals inherit the nearest Flowup scope and theme.

Copied files belong to the consuming project. Record the Git revision and compare local changes before applying upstream fixes. Updating Flowup leaves these files untouched.

For each visited record, copy its `core` files as well. Resolve the part after `core/` against the repository's `packages/ui-core/src/` directory (`coreSource`). For example, copy `packages/ui-core/src/option.ts` to `client/ui/core/option.ts`. The repository uses a local directory link for development. Consumer projects use regular files and no extra runtime package.

For each `browser` file, resolve the part after `browser/` against `packages/ui-browser/src/` (`browserSource`) and keep the destination `browser/` directory. Use the catalog's repository-relative `themeSource` for the stylesheet.

## Control conventions

See the [cross-framework contract](../ui-core/README.md) for value semantics, events, and adapter responsibilities.

Pass `value` and `onChange` for parent-owned state. Omit `value` and pass `defaultValue` for a local initial value. A supplied `undefined` resets a controlled field to its empty state. Boolean controls use `checked` and `defaultChecked`. Text inputs emit strings on input. Numeric fields and single selections use `null` for empty values, multiple selections use arrays. Set initial selections explicitly. `onSelect` receives the original option when a single selection is made.

Use `items` and `onChange` to synchronize an EditableList with the editor, or `defaultItems` to initialize it once. Replace the array to reset the list. Supply a stable, unique `itemKey` to preserve row state across reordering. Without a key, external replacements reuse rows by index.

## Maintain the source

The private workspace package lets [framework-gallery](../../examples/framework-gallery) use this directory directly. Its package name is only available in this repository. Keep each control self-contained with an `index.ts` that exports its public values by name. Use static relative imports for sibling controls. After changing exports, imports or files, run `pnpm --filter @flowup-internal/ui-solid catalog` and commit the updated catalog. Run `pnpm check` from the repository root to validate it and the examples.
