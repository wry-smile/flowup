import type { FileMap, TemplateContext } from '../../../../commands/gen/context'
import { renderEta } from '../../eta'
import { renderVueTypes } from '../framework-assets'
import appTemplate from '../../../files/node/client/vue/App.vue.eta?raw'
import dialogTemplate from '../../../files/node/client/vue/components/DialogRoot.vue.eta?raw'
import configurationTemplate from '../../../files/node/client/vue/components/ConfigurationPanel.vue.eta?raw'
import behaviorTemplate from '../../../files/node/client/vue/components/BehaviorPanel.vue.eta?raw'
import childValueTemplate from '../../../files/node/client/vue/components/ChildValue.vue.eta?raw'
import lifecycleTemplate from '../../../files/node/client/vue/components/LifecyclePanel.vue.eta?raw'
import integrationTemplate from '../../../files/node/client/vue/components/IntegrationPanel.vue.eta?raw'
import hydrateTemplate from '../../../files/node/client/vue/hydrate.ts.eta?raw'

export function renderVueNodeFiles(
  ctx: TemplateContext,
  kind: 'node' | 'plugin' = 'node',
): FileMap {
  const scopeConstant = kind === 'node' ? 'NODE_SCOPE' : 'PLUGIN_SCOPE'
  return {
    'client/App.vue': renderEta(appTemplate, { scopeConstant }),
    'client/components/DialogRoot.vue': renderEta(dialogTemplate, { scopeConstant }),
    'client/components/ConfigurationPanel.vue': renderEta(configurationTemplate, { ctx }),
    'client/components/BehaviorPanel.vue': renderEta(behaviorTemplate, { ctx }),
    'client/components/ChildValue.vue': renderEta(childValueTemplate, { ctx }),
    'client/components/LifecyclePanel.vue': renderEta(lifecycleTemplate, { ctx }),
    'client/components/IntegrationPanel.vue': renderEta(integrationTemplate, { ctx }),
    'client/hydrate.ts': renderEta(hydrateTemplate, {
      ctx,
      i18nConstant: kind === 'node' ? 'NODE_I18N_ROOT' : 'PLUGIN_I18N_ROOT',
    }),
    'types/vue.d.ts': renderVueTypes(),
  }
}
