import { PLUGIN_SCOPE } from '../constant'
import { $t, useData } from './hydrate'
import BehaviorPanel from './components/BehaviorPanel'
import ConfigurationPanel from './components/ConfigurationPanel'
import IntegrationPanel from './components/IntegrationPanel'
import LifecyclePanel from './components/LifecyclePanel'

export default function App() {
  const data = useData()
  const [items, setItems] = data.refs.items

  return (
    <main class="grid min-w-0 grid-cols-1 gap-3" data-flowup-scope={PLUGIN_SCOPE}>
      <ConfigurationPanel />
      <BehaviorPanel items={items()} onItemsChange={setItems} />
      <LifecyclePanel />
      <IntegrationPanel />
      <details class="overflow-hidden rounded-xl border border-dashed border-slate-300 bg-white">
        <summary>
          {$t('panel.stateInspector')}
          <span>{$t('panel.editorDraft')}</span>
        </summary>
        <p class="mt-0.5 text-[10px] text-slate-500">{$t('panel.doneAndDeploy')}</p>
        <pre class="max-h-44 overflow-auto border-t border-slate-200 p-3 text-[9px] leading-4 whitespace-pre-wrap text-slate-500">
          {JSON.stringify(data.state, null, 2)}
        </pre>
      </details>
    </main>
  )
}
