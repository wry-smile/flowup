import { createClientI18n } from '@wry-smile/flowup/client'
import { defineData, type ValidationRules } from '@wry-smile/flowup/client/vue'
import { NODE_I18N_ROOT } from '../constant'
import type { SimpleNodeProperties } from '../types'

export const $t = createClientI18n(RED, NODE_I18N_ROOT)

export const DEFAULT_HYDRATE_STATE: SimpleNodeProperties = {
  name: undefined,
  framework: 'Vue',
  mode: 'normal',
  enabled: true,
  price: 12,
  quantity: 2,
  items: ['Vue', 'React', 'Solid'],
}

export const data = defineData(DEFAULT_HYDRATE_STATE)
export const { useData } = data
export const rules: ValidationRules<SimpleNodeProperties> = {
  quantity: {
    required: true,
    validate: value =>
      Number.isInteger(value) && value > 0 ? undefined : 'Enter a positive integer.',
  },
}
