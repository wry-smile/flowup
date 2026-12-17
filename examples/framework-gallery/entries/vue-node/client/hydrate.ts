import { NODE_I18N_ROOT } from '../constant'
import { createClientI18n } from '@wry-smile/flowup/client'
import { defaults } from '@flowup-internal/ui-vue/showcase/model'
import { defineData } from '@wry-smile/flowup/client/vue'

export const $t = createClientI18n(RED, NODE_I18N_ROOT)
export const data = defineData({ settings: defaults })
export const { useData } = data
