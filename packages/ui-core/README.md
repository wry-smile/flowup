# Flowup editor component contract

Solid is the reference implementation. React implements the initial input and selection controls. Vue is a planned adapter. The TypeScript modules in [src](src) define shared data and behavior. Import the specific module a control needs so copying one control pulls in only its dependencies.

## Binding

| Control                                                                    | Input and initial value                   | Emitted value                        | Empty state                                   |
| -------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------ | --------------------------------------------- |
| TextInput, Textarea, InputGroup                                            | value, defaultValue                       | string                               | `''`                                          |
| InputNumber                                                                | value, defaultValue                       | number or null                       | `null`                                        |
| RangeInput                                                                 | value, defaultValue                       | number                               | minimum or 0                                  |
| Checkbox, Radio, Switch                                                    | checked, defaultChecked                   | boolean                              | `false`                                       |
| Select, SearchSelect, AsyncSearchSelect, TreeSelect, RadioGroup, Segmented | value, defaultValue                       | option key or null                   | `null`                                        |
| MultiSelect, CheckboxGroup                                                 | value, defaultValue                       | array of option keys                 | `[]`                                          |
| DateTimePicker                                                             | value, defaultValue                       | local string, { start, end } or null | `null`                                        |
| EditableList                                                               | items, defaultItems                       | array of rows                        | `[]`                                          |
| TypedInput                                                                 | value, defaultValue and type, defaultType | (value, type)                        | `''` for text, `null` for empty numeric input |

Determine ownership from prop presence at mount. An omitted prop reads the default once. A supplied prop remains parent-owned even when reset to undefined. Preserve 0, false and empty strings. Avoid mixing controlled and local ownership for the same field. For lists, edits may be previewed locally. A replacement array reconciles the view without emitting a change.

Solid and React use camelCase props and `onChange`. Vue uses the same configuration keys with named models (`v-model:value`, `v-model:checked`, `v-model:items`, `v-model:type`). Vue emits the relevant model update before the semantic `change` event. Detect supplied keys before applying framework defaults. TypedInput reports both value and type together. Bind each state update once.

## Events and identity

- User edits emit the normalized value. Initial render, prop synchronization and canceled drafts are silent. Native input events are adapter-specific.
- Select options have unique string, number or boolean keys. Keep original metadata and key types. Single selection calls `onChange(key)` then `onSelect(option)`. An explicit clear emits the empty value then `onClear()` when available. Disabled options cannot be picked. Filtering preserves the source objects.
- Async searches receive the query and cancellation signal. The view adapter cancels obsolete requests and ignores stale results. Only the latest request can replace the options.
- DateTimePicker keeps a local draft. Confirm commits it. Escape and outside dismissal discard it. Date strings use local calendar values.
- EditableList reuses rows by stable unique `itemKey`, falling back to index. A completed drop emits `onSort` then `onChange` for each affected list. Cancellation restores the original order.

## Boundaries

Core modules use only ES2022 and relative imports. They own normalization, data types, matching and conversion. Keep JSX, slots, refs, signals, CSS, focus, popup positioning, drag events, timers, cancellation and RED editor calls in adapters. Each adapter can add rendering props. Keep validation and deployment decisions in the consuming Node-RED editor.

For example, [SelectProps](src/select.ts) defines the generic option and event types. [Solid SelectView](../ui-solid/src/shared/select.ts) supplies the renderer and portal target. The React adapter returns ReactNode and a Vue adapter can provide scoped slots with the same option and selected arguments.

Run `pnpm test:ui-core` for the DOM-free type check and behavior tests. Run `pnpm check` to include adapter tests, standalone source copies and Node-RED integration.
