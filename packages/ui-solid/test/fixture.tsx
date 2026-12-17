import { render } from '@solidjs/web'
import { createSignal, flush } from 'solid-js'
import {
  AsyncSearchSelect,
  CheckboxGroup,
  Dialog,
  EditableList,
  InputNumber,
  Select,
  TextInput,
} from '../src'

export { flush }
export function mount(root: HTMLElement, emit: (value: unknown) => void) {
  const [items, setItems] = createSignal([{ id: 1, text: 'initial' }])
  const [open, setOpen] = createSignal(false)
  const [controlled, setControlled] = createSignal<string | undefined>('saved')
  const requests: AbortSignal[] = []
  const dispose = render(
    () => (
      <>
        <TextInput defaultValue="default" clearable onChange={emit} />
        <InputNumber defaultValue={0} onChange={emit} />
        <CheckboxGroup options={[{ label: 'Payload', value: 'payload' }]} onChange={emit} />
        <TextInput id="controlled" value={controlled()} defaultValue="fallback" onChange={emit} />
        <AsyncSearchSelect
          id="remote"
          loadOptions={(_, signal) => {
            requests.push(signal)
            return new Promise<never>(() => {})
          }}
        />
        <EditableList
          items={items()}
          sortable
          itemKey={item => item.id}
          onChange={emit}
          renderItem={({ item }) => <span data-row>{item().text}</span>}
        />
        <button id="launch" onClick={() => setOpen(true)}>
          Open
        </button>
        <Dialog open={open()} title="Dialog" onClose={() => setOpen(false)}>
          <Select
            options={[{ value: false, label: 'False', id: 42 }]}
            placeholder="Empty"
            clearable
            onChange={emit}
            onSelect={option => emit(option.id)}
          />
        </Dialog>
      </>
    ),
    root,
  )
  return { dispose, setItems, setControlled, requests }
}
