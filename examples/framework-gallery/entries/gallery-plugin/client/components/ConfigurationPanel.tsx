import { createFields } from '@wry-smile/flowup/client/solid'
import { useData, rules } from '../hydrate'

export default function ConfigurationPanel() {
  const data = useData()
  const [name, setName] = data.refs.name
  const [framework, setFramework] = data.refs.framework
  const [mode, setMode] = data.refs.mode
  const [enabled, setEnabled] = data.refs.enabled
  const [price, setPrice] = data.refs.price
  const quantity = createFields(data, rules).quantity
  const total = () => Number(price() || 0) * Number(quantity.value() || 0)
  return (
    <section class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <header class="flex items-center justify-between gap-3 border-b border-slate-200 px-3.5 py-2.5">
        <div>
          <h2 class="m-0 text-xs font-semibold">01 · Node Configuration</h2>
          <p class="mt-0.5 text-[10px] text-slate-500">
            Node-RED saves on Done and persists on Deploy
          </p>
        </div>
        <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-500">
          ● persisted
        </span>
      </header>
      <div class="grid gap-3 p-3.5">
        <label>
          <span class="mb-1.5 block text-[11px] font-medium text-slate-500">Name</span>
          <input
            class="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 transition outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100"
            value={name() || ''}
            onInput={event => setName(event.currentTarget.value)}
          />
        </label>
        <div class="grid grid-cols-2 gap-3">
          <label>
            <span class="mb-1.5 block text-[11px] font-medium text-slate-500">Framework</span>
            <select
              class="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 transition outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100"
              value={framework()}
              onChange={event => setFramework(event.currentTarget.value)}
            >
              <option>Vue</option>
              <option>React</option>
              <option>Solid</option>
            </select>
          </label>
          <label>
            <span class="mb-1.5 block text-[11px] font-medium text-slate-500">Mode</span>
            <select
              class="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 transition outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100"
              value={mode()}
              onChange={event => setMode(event.currentTarget.value)}
            >
              <option value="normal">Normal</option>
              <option value="compact">Compact</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
        </div>
        <label class="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
          <span>
            <strong class="text-[11px] font-medium text-slate-900">Enabled</strong>
            <small class="text-[10px] text-slate-500">Persist boolean configuration</small>
          </span>
          <input
            type="checkbox"
            checked={enabled()}
            onChange={event => setEnabled(event.currentTarget.checked)}
          />
        </label>
        <div class="grid grid-cols-[1fr_1fr_auto] items-end gap-3 max-[480px]:grid-cols-2">
          <label>
            <span class="mb-1.5 block text-[11px] font-medium text-slate-500">Price</span>
            <input
              class="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 transition outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100"
              type="number"
              min="0"
              value={price()}
              onInput={event => setPrice(Number(event.currentTarget.value || 0))}
            />
          </label>
          <label>
            <span class="mb-1.5 block text-[11px] font-medium text-slate-500">Quantity</span>
            <input
              class="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 transition outline-none focus:border-indigo-400 focus:ring-3 focus:ring-indigo-100"
              type="number"
              min="1"
              required={quantity.required}
              aria-invalid={quantity.error() ? 'true' : 'false'}
              value={quantity.value()}
              onInput={event => quantity.setValue(Number(event.currentTarget.value))}
            />
            {quantity.error() && <span role="alert">{quantity.error()}</span>}
          </label>
          <div class="min-w-20 rounded-lg bg-indigo-50 px-3 py-2 text-indigo-700">
            <small class="block text-[9px] font-medium tracking-wide text-indigo-500 uppercase">
              Total
            </small>
            <strong>${total().toFixed(2)}</strong>
          </div>
        </div>
      </div>
    </section>
  )
}
