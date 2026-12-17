# React editor controls for Flowup

These editable sources target existing React 19 editors with React DOM, automatic JSX and scoped UnoCSS using the Flowup Wind4 preset. The CLI currently generates Solid and Vue starters. The private workspace name is only for use in this repository.

[Component catalog](registry.json) · [Cross-framework contract](../ui-core/README.md) · [Theme](../ui-browser/src/theme.css)

| Use | Exports |
| --- | --- |
| Text and numbers | TextInput, Textarea, InputGroup, InputNumber (also NumberInput), RangeInput |
| Boolean and grouped choices | Checkbox, Radio, Switch, CheckboxGroup, RadioGroup, Segmented |
| Lists and trees | Select, SearchSelect, MultiSelect, AsyncSearchSelect, TreeSelect |
| Node-RED editors | TypedInput, CodeEditor, EditableList |
| Dates and times | DateTimePicker |
| Layout and actions | FormRow, Button, IconButton, Tabs, Collapse, Icon |
| Feedback and overlays | Alert, Loading, Tag, Badge, Tooltip, Popover, Dialog, Drawer |

## Interactive preview

Run `pnpm showcase:react` from the repository root. The [same component gallery](examples/showcase/index.tsx) runs in the React Showcase node of [framework-gallery](../../examples/framework-gallery).

Inside Node-RED, TypedInput and CodeEditor use the host editor and require `@types/node-red` for TypeScript. The standalone preview uses a textarea for code, text labels for host icons and browser prompts for JSON and expressions. EditableList render callbacks receive the item and index as React values.

## Copy a control

Use one Git revision for the adapter, core and browser files. Find the export in the catalog and follow each record's `components` recursively. Copy each file once into an adapter-specific directory such as `client/ui/`.

| Catalog field | Source | Destination relative to client/ui |
| --- | --- | --- |
| files | packages/ui-react/ followed by the record's path and filename | component key followed by filename |
| shared | packages/ui-react/src/shared/ | shared/ |
| core | packages/ui-core/src/ | core/ |
| browser | packages/ui-browser/src/ | browser/ |
| themeSource | packages/ui-browser/src/theme.css | theme.css |

Keep the relative paths within each directory. For example, `browser/navigation.ts` comes from `packages/ui-browser/src/navigation.ts`. Use regular files in the consuming project. Install the union of dependencies in the visited records. Selectors need `@floating-ui/dom`. Include the copied TS and TSX files in utility extraction. Import `./ui/theme.css` once from the editor entry and keep the existing `data-flowup-scope` on a wrapper with `data-fui-root`.

## Bind a field

```tsx
import { Select } from './ui/select'

const devices = [{ value: 0, label: 'Gateway', serial: 'GW-01' }]

export function DeviceField({ id, update }: {
  id: number | null
  update: (id: number | null) => void
}) {
  return (
    <Select
      options={devices}
      value={id}
      onChange={update}
      renderOption={device => <span>{device.label} · {device.serial}</span>}
      placeholder="Choose a device"
      clearable
    />
  )
}
```

Use the editor draft as the source of `id`. Commit it on Done and discard it on Cancel. Use `defaultValue` for local initialization. A clear action emits `null` for single selection and `[]` for multiple selection. React render callbacks return ReactNode and styling props use `className`.

Run `pnpm --filter @flowup-internal/ui-react catalog` after changing source dependencies. The workspace tests compile isolated copies, bundle them with Vite and exercise mounted controls under Strict Mode.
