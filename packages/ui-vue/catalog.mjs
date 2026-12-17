import { parse } from 'vue/compiler-sfc'
import { catalogFor } from '../../scripts/ui/catalog.mjs'

catalogFor(import.meta.dirname, 'vue', (text, filename) => {
  const { descriptor, errors } = parse(text, { filename })
  if (errors.length) throw new AggregateError(errors, 'Cannot parse ' + filename)
  return [descriptor.script?.content, descriptor.scriptSetup?.content].join('\n')
})
