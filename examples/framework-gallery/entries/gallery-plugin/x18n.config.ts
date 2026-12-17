import { PLUGIN_I18N_ROOT } from './constant/index'
import { defineX18nConfig } from '@wry-smile/flowup/x18n'

export default defineX18nConfig({
  root: PLUGIN_I18N_ROOT,
  filename: 'messages.json',
})
