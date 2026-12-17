import type { TemplateContext } from '../../commands/gen/context'
import template from '../files/shared/x18n.config.ts.eta?raw'
import { renderEta } from './eta'

export function renderX18n(
  { name, messageFile, locales }: TemplateContext,
  kind: 'node' | 'plugin',
): string {
  return renderEta(template, {
    i18nConstant: kind === 'node' ? 'NODE_I18N_ROOT' : 'PLUGIN_I18N_ROOT',
    name,
    filename: messageFile,
    locale: locales.includes('en-US') ? 'en-US' : locales[0],
  })
}
