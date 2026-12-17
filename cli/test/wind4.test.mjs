import assert from 'node:assert/strict'
import test from 'node:test'
import { createGenerator } from '@unocss/core'
import { presetFlowupWind4 } from '../dist/index.js'

test('Flowup Wind4 resolves CSS variables and keeps the original scoped class', async () => {
  const uno = await createGenerator({ presets: [presetFlowupWind4({ scope: 'demo' })] })
  for (const token of [
    'bg-(--fui-surface)',
    'hover:text-(--fui-accent)',
    'peer-focus-visible:ring-(--fui-focus)/40',
    'rounded-(--fui-radius)',
  ]) {
    const result = await uno.generate(token)
    assert.ok(result.matched.has(token), `${token} should match`)
    assert.match(result.css, /\[data-flowup-scope="demo"\]/)
    assert.match(result.css, /var\(--fui-/)
  }
})
