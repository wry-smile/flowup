import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, relative, sep, dirname } from 'node:path'
import ts from 'typescript'

export function catalogFor(ui, framework, readSfc) {
  const root = resolve(ui, 'src')
  const provided =
    framework === 'vue'
      ? ['vue', 'node-red']
      : framework === 'react'
        ? ['react', 'react-dom', 'node-red']
        : ['solid-js', '@solidjs/web', 'node-red']
  const output = resolve(ui, 'registry.json')
  const names = readdirSync(root, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !['shared', 'browser', 'core'].includes(entry.name))
    .map(entry => entry.name)
    .sort()

  function describe(name) {
    const directory = resolve(root, name)
    const files = readdirSync(directory, { recursive: true })
      .map(path => path.split(sep).join('/'))
      .filter(path => /\.(?:tsx?|vue)$/.test(path))
      .sort()
    const components = new Set()
    const dependencies = new Set()
    const exports = []
    const shared = new Set()
    const core = new Set()
    const browser = new Set()
    for (const path of files) {
      scan(path)
    }
    function scan(path) {
      const file = resolve(directory, path)
      const text = readFileSync(file, 'utf8')
      const code = path.endsWith('.vue') ? readSfc(text, file) : text
      const source = ts.createSourceFile(
        file,
        code,
        ts.ScriptTarget.Latest,
        false,
        path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      )
      for (const statement of source.statements) {
        if (!ts.isExportDeclaration(statement) && !ts.isImportDeclaration(statement)) continue
        if (
          path === 'index.ts' &&
          ts.isExportDeclaration(statement) &&
          !statement.isTypeOnly &&
          statement.exportClause &&
          ts.isNamedExports(statement.exportClause)
        ) {
          for (const item of statement.exportClause.elements)
            if (!item.isTypeOnly) exports.push(item.name.text)
        }
        const id = statement.moduleSpecifier?.text
        if (!id) continue
        if (!id.startsWith('.')) {
          if (!provided.includes(id)) dependencies.add(id)
          continue
        }
        const sibling = relative(root, resolve(dirname(file), id)).split(sep)[0]
        if (sibling === 'shared' || sibling === 'core' || sibling === 'browser') {
          const sources = sibling === 'core' ? core : sibling === 'browser' ? browser : shared
          const base = resolve(dirname(file), id)
          const dependency = [base + '.ts', base + '.tsx'].find(path => existsSync(path))
          if (!dependency) throw new Error('Missing dependency ' + id + ' in ' + file)
          const sourcePath = relative(root, dependency).split(sep).join('/')
          if (!sources.has(sourcePath)) {
            sources.add(sourcePath)
            scan('../' + sourcePath)
          }
          continue
        }
        if (!names.includes(sibling)) throw new Error('Unexpected import in ' + file + ': ' + id)
        if (sibling !== name) components.add(sibling)
      }
    }
    if (!exports.length) throw new Error('Missing named exports for ' + name)
    return {
      path: 'src/' + name,
      exports,
      files,
      shared: [...shared].sort(),
      core: [...core].sort(),
      browser: [...browser].sort(),
      components: [...components].sort(),
      dependencies: [...dependencies].sort(),
    }
  }

  const catalog = {
    framework,
    browserSource: 'packages/ui-browser/src',
    coreSource: 'packages/ui-core/src',
    theme: 'src/theme.css',
    themeSource: 'packages/ui-browser/src/theme.css',
    components: Object.fromEntries(names.map(name => [name, describe(name)])),
  }
  const json = JSON.stringify(catalog, null, 2) + '\n'
  if (process.argv.includes('--check')) {
    if (readFileSync(output, 'utf8') !== json)
      throw new Error(
        'Refresh registry.json with pnpm --filter @flowup-internal/ui-' + framework + ' catalog',
      )
  } else writeFileSync(output, json)
}
