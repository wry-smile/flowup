import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'
import { build } from 'vite'
import solid from '@solidjs/vite-plugin'

const adapters = resolve(import.meta.dirname, '../../packages')

// Compile each adapter with its own JSX runtime and compare the actual controls in isolated DOMs.
async function renderer(framework: 'solid' | 'vue' | 'react') {
  const root = resolve(adapters, 'ui-' + framework)
  const entry = resolve(root, 'test/render-controls.ts')
  const source =
    framework === 'solid'
      ? `import {render} from '@solidjs/web'
 import {flush} from 'solid-js'
 export function mount(root,name,props){
 const dispose=render(()=>controls[name](props),root);flush();return dispose
 }`
      : `import {createElement} from 'react'
 import {flushSync} from 'react-dom'
 import {createRoot} from 'react-dom/client'
 export function mount(root,name,props){
 const app=createRoot(root)
 flushSync(()=>app.render(createElement(controls[name],props)))
 return ()=>app.unmount()
 }`
  const result = await build({
    root,
    configFile: false,
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'control-fixture',
        resolveId(id) {
          if (id === entry) return id
        },
        load(id) {
          if (id === entry) {
            const demo = framework === 'solid' ? '../examples/showcase/src' : '../examples/showcase'
            return (
              `import * as ui from '../src/index';import {ComponentShowcase} from '${demo}';const controls={...ui,ComponentShowcase};` +
              source
            )
          }
        },
      },
      ...(framework === 'solid' ? [solid()] : []),
    ],
    build: { write: false, lib: { entry, name: 'Fixture', formats: ['iife'] } },
  })
  assert.ok(Array.isArray(result))
  const [bundle] = result
  const { window } = new JSDOM('<main data-flowup-scope="test"></main>', {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  })
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.assign(window, {
    RED: {
      editor: {
        createEditor: ({ value }: { value: unknown }) => ({
          on() {},
          getValue: () => value,
          destroy() {},
        }),
      },
    },
  })
  const { mount } = window.eval(
    bundle.output.find(item => item.type === 'chunk')!.code + '\n;Fixture',
  ) as { mount(root: HTMLElement, name: string, props: Record<string, unknown>): () => void }
  const doc: Document = window.document
  const main = doc.querySelector('main')!
  return {
    close: () => window.close(),
    async render(name: string, props: Record<string, unknown>, expanded = false) {
      const dispose = mount(main, name, props)
      try {
        let target = main
        if (expanded || props.open) {
          if (expanded) main.querySelector<HTMLElement>('[aria-haspopup]')!.click()
          await new Promise(resolve => setTimeout(resolve, 50))
          target = doc.querySelector<HTMLElement>('[data-fui-root]')!
          assert.ok(target)
        }
        return Array.from(target.querySelectorAll('*'), element => [
          element.localName,
          name === 'ComponentShowcase' && !element.childElementCount
            ? (element.localName === 'textarea' || element.localName === 'input'
                ? (element as HTMLInputElement).value
                : (element.textContent ?? '')
              )
                .trim()
                .replace(/\s+/g, ' ')
                .replace(/^(Solid|React) components/, 'UI components')
            : null,
          Array.from(element.classList).sort().join(' '),
          element.getAttribute('data-fui-control'),
          element.getAttribute('data-fui-status'),
          element.getAttribute('d'),
        ])
      } finally {
        dispose()
      }
    },
  }
}
const options = [
  { value: 0, label: 'Zero' },
  { value: false, label: 'False', disabled: true },
]
test('React controls match Solid element order, styles, status and SVG paths', async t => {
  const reference = await renderer('solid')
  t.after(reference.close)
  const react = await renderer('react')
  t.after(react.close)
  for (const mode of ['date', 'time', 'date-range', 'datetime-range', 'time-range']) {
    await t.test('DateTimePicker ' + mode, async () => {
      const start = mode.startsWith('time') ? '09:00:00' : '2026-10-01 09:00:00'
      const end = mode.startsWith('time') ? '17:30:00' : '2026-10-19 17:30:00'
      const props = { mode, value: mode.endsWith('-range') ? { start, end } : start }
      assert.deepEqual(
        await react.render('DateTimePicker', props, true),
        await reference.render('DateTimePicker', props, true),
      )
    })
  }
  for (const [name, props] of Object.entries({
    TextInput: { value: 'example', clearable: true, description: 'help' },
    Textarea: { value: 'example', clearable: true, description: 'help' },
    InputGroup: { prefix: 'msg.', suffix: 'ms' },
    InputNumber: { value: 0, unit: 'ms', clearable: true },
    RangeInput: { value: 20, unit: '%' },
    Checkbox: { checked: true },
    Radio: { checked: true },
    Switch: { checked: true },
    Segmented: { options, value: 0 },
    CheckboxGroup: { options, value: [0] },
    RadioGroup: { options, value: 0 },
    Select: { options, value: 0, clearable: true },
    SearchSelect: { options, value: 0, clearable: true },
    AsyncSearchSelect: { value: 0, valueLabel: 'Zero', loadOptions: async () => options },
    MultiSelect: { options, value: [0], clearable: true },
    TreeSelect: { options, value: 0, clearable: true },
    Button: { variant: 'primary', children: 'Ok' },
    IconButton: { label: 'Add', children: '+' },
    Alert: { children: 'Status' },
    Tag: { variant: 'info', children: 'Tag' },
    Badge: { children: 'Label' },
    Loading: {},
    Tooltip: { content: 'help', children: 'Hover' },
    Collapse: { title: 'Section', defaultOpen: true, children: 'Content' },
    Tabs: {
      items: [
        { id: 'a', label: 'One', content: 'First' },
        { id: 'b', label: 'Two', content: 'Second' },
      ],
    },
    Popover: { trigger: 'Open', children: 'Content' },
    Dialog: { open: true, title: 'Modal', footer: 'Footer', onClose() {}, onFullscreenChange() {} },
    Drawer: { open: true, title: 'Drawer', footer: 'Footer', onClose() {} },
    TypedInput: { type: 'json', value: '{}' },
    CodeEditor: { value: 'return msg;' },
    EditableList: { items: [{ id: 1 }], sortable: true, header: 'Rows', renderItem: () => 'Row' },
    DateTimePicker: { mode: 'datetime', value: '2026-10-19 09:30:15' },
    ComponentShowcase: {},
    FormRow: { label: 'Name', required: true, error: 'Required' },
  })) {
    await t.test(name, async () => {
      for (const extra of [{ status: 'warning' }, { disabled: true, status: 'error' }]) {
        const input = { ...props, ...extra }
        assert.deepEqual(await react.render(name, input), await reference.render(name, input))
      }
      if (name.endsWith('Select') || name === 'Popover' || name === 'DateTimePicker') {
        assert.deepEqual(
          await react.render(name, props, true),
          await reference.render(name, props, true),
        )
      }
    })
  }
})
