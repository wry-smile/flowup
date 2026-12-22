import type { Catalog } from './catalog'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import ts from 'typescript'

export function testCatalog(
  ui: string,
  bundle?: (roots: string[], theme: string) => Promise<void>,
) {
  const catalog: Catalog = JSON.parse(readFileSync(resolve(ui, 'registry.json'), 'utf8'))

  test('each catalog entry compiles using only its own declared source closure', async t => {
    const tmp = mkdtempSync(resolve(ui, '.catalog-test-'))
    t.after(() => rmSync(tmp, { recursive: true, force: true }))
    const roots = []
    for (const name of Object.keys(catalog.components)) {
      const visited = new Set()
      const dest = resolve(tmp, name)
      function copy(source: string, path: string) {
        const target = resolve(dest, path)
        mkdirSync(dirname(target), { recursive: true })
        copyFileSync(source, target)
      }
      function visit(key: string) {
        if (visited.has(key)) return
        visited.add(key)
        const entry = catalog.components[key]
        for (const path of entry.files) copy(resolve(ui, entry.path, path), key + '/' + path)
        for (const path of entry.shared) copy(resolve(ui, 'src', path), path)
        for (const path of entry.core) {
          assert.match(path, /^core\/[\w-]+\.ts$/)
          copy(resolve(ui, '../..', catalog.coreSource, path.slice('core/'.length)), path)
        }
        for (const path of entry.browser) {
          assert.match(path, /^browser\/[\w-]+\.ts$/)
          copy(resolve(ui, '../..', catalog.browserSource, path.slice('browser/'.length)), path)
        }
        entry.components.forEach(visit)
      }
      visit(name)
      roots.push(resolve(dest, name, 'index.ts'))
    }
    if (bundle) await bundle(roots, resolve(ui, '../..', catalog.themeSource))
    const program = ts.createProgram(roots, {
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      jsx: catalog.framework === 'react' ? ts.JsxEmit.ReactJSX : ts.JsxEmit.Preserve,
      jsxImportSource: catalog.framework === 'react' ? 'react' : '@solidjs/web',
      types: ['vite/client'],
    })
    const diagnostics = ts.getPreEmitDiagnostics(program)
    assert.equal(
      diagnostics.length,
      0,
      ts.formatDiagnostics(diagnostics, {
        getCurrentDirectory: () => tmp,
        getCanonicalFileName: name => name,
        getNewLine: () => '\n',
      }),
    )
  })
}
