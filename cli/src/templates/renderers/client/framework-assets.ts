import { renderEta } from '../eta'
import vueTypesTemplate from '../../files/shared/types/vue.d.ts.eta?raw'

export function renderVueTypes(): string {
  return renderEta(vueTypesTemplate, {})
}
