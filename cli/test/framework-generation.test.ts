import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, readFile, symlink } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { tsImport } from 'tsx/esm/api'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { transformWithOxc } from 'vite'
import { createTemporaryRoot } from './helpers/fixtures'

const execFileAsync = promisify(execFile)
const cli = resolve(import.meta.dirname, '../dist/bin/flowup.js')

function importGenerated(...parts: string[]) {
  return tsImport(pathToFileURL(join(...parts)).href, import.meta.url)
}

async function gen(cwd: string, ...args: string[]) {
  return execFileAsync(process.execPath, [cli, 'gen', ...args], { cwd })
}

async function linkFlowup(dir: string) {
  const scope = join(dir, 'node_modules/@wry-smile')
  await mkdir(scope, { recursive: true })
  await symlink(resolve(import.meta.dirname, '..'), join(scope, 'flowup'), 'junction')
}

async function checkX18n(dir: string, name: string, label: string) {
  const { default: config } = await importGenerated(dir, 'x18n.config.ts')
  assert.equal(config.sourceLocale, 'en-US')
  assert.equal(config.usage.calls[0].callee, '$t')
  const file = config.resources[0].pattern.replace('{locale}', 'zh-CN')
  const messages = JSON.parse(await readFile(join(dir, file), 'utf8'))
  const transform = config.plugins[0].transformResource
  assert.equal(transform.read(messages).label.name, label)
  assert.deepEqual(transform.toStored(['label', 'name']), [name, 'label', 'name'])
}

async function checkNodeConstants(
  dir: string,
  client: string,
  scope: string,
  root: string,
  name: string,
) {
  const constants = await importGenerated(dir, 'constant/index.ts')
  assert.equal(constants.NODE_SCOPE, scope)
  assert.equal(constants.NODE_I18N_ROOT, root)
  assert.equal(constants.NODE_NAME, name)
  assert.equal(
    constants.NODE_PALETTE_LABEL((key: string) => 'translated:' + key),
    'translated:title',
  )
  assert.ok(client.includes('paletteLabel: () => NODE_PALETTE_LABEL($t)'))
  assert.ok(client.includes('return this.name || NODE_PALETTE_LABEL($t)'))
  const { default: config } = await importGenerated(dir, 'x18n.config.ts')
  for (const locale of ['en-US', 'zh-CN']) {
    const file = config.resources[0].pattern.replace('{locale}', locale)
    const messages = JSON.parse(await readFile(join(dir, file), 'utf8'))
    assert.ok(messages[root].title)
  }
}

for (const framework of ['vue', 'solid']) {
  test(`${framework} single-entry node and plugin scaffolds`, async t => {
    const root = await createTemporaryRoot(t, `flowup-${framework}-single-`)
    await gen(
      root,
      '--type',
      'node',
      '--name',
      `${framework}-node`,
      '--framework',
      framework,
      '--unocss',
      '--locales',
      'en-US,zh-CN',
      '--non-interactive',
    )
    await gen(
      root,
      '--type',
      'plugin',
      '--name',
      `${framework}-plugin`,
      '--framework',
      framework,
      '--unocss',
      '--locales',
      'en-US,zh-CN',
      '--non-interactive',
    )

    for (const type of ['node', 'plugin']) {
      const dir = join(root, `${framework}-${type}`)
      await linkFlowup(dir)
      await checkX18n(dir, `${framework}-${type}`, type === 'node' ? '名称' : '显示名称')
      const packageJson = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
      assert.ok(packageJson.devDependencies['@types/node'])
      assert.equal(packageJson.scripts.typecheck, 'tsc -b')
      const client = await readFile(
        join(dir, framework === 'vue' ? 'client/index.ts' : 'client/index.tsx'),
        'utf8',
      )
      const app = await readFile(
        join(dir, framework === 'vue' ? 'client/App.vue' : 'client/App.tsx'),
        'utf8',
      )
      assert.match(client, /virtual:uno\.css/)
      assert.doesNotMatch(app, /@jsxImportSource/)
      if (framework === 'solid')
        assert.match(
          await readFile(join(dir, 'tsconfig.app.json'), 'utf8'),
          /"jsxImportSource": "@solidjs\/web"/,
        )
      const readme = await readFile(join(dir, 'README.md'), 'utf8')
      if (framework === 'solid') {
        assert.match(readme, /packages\/ui-solid/)
        assert.match(readme, /flowup-components/)
      } else assert.doesNotMatch(readme, /packages\/ui-solid/)
      const hydrate = await readFile(join(dir, 'client/hydrate.ts'), 'utf8')
      assert.ok(
        hydrate.includes(
          `createClientI18n(RED, ${type === 'node' ? 'NODE_I18N_ROOT' : 'PLUGIN_I18N_ROOT'})`,
        ),
      )
      assert.match(hydrate, /export const \$t =/)
      assert.match(hydrate, /export const DEFAULT_HYDRATE_STATE/)
      assert.match(hydrate, /export const \{ useData \} = data/)
      assert.doesNotMatch(app, /data\.useData/)
      const panel = await readFile(
        join(dir, 'client/components/ConfigurationPanel.' + (framework === 'vue' ? 'vue' : 'tsx')),
        'utf8',
      )
      assert.doesNotMatch(
        [hydrate, client, panel].join('\n'),
        /ValidationRules|createFields|\brules\b|role="alert"/,
      )
      if (type === 'node') {
        const name = `${framework}-node`
        await checkNodeConstants(dir, client, name, name, name)
        assert.ok(
          client.includes(
            'target: `#dialog-form [data-flowup-scope="${NODE_SCOPE}"].flowup-' +
              framework +
              '-root`',
          ),
        )
      }
      await assert.rejects(readFile(join(dir, 'client/i18n.ts'), 'utf8'))
      assert.ok(
        packageJson.devDependencies[
          framework === 'solid' ? '@solidjs/vite-plugin' : '@vitejs/plugin-vue'
        ],
      )
      assert.match(
        await readFile(join(dir, 'flowup.config.ts'), 'utf8'),
        /presetFlowupWind4\(\{ scope \}\)/,
      )
      if (framework === 'solid') {
        assert.match(packageJson.devDependencies['solid-js'], /^\^2\./)
        assert.match(packageJson.devDependencies['@solidjs/web'], /^\^2\./)
        assert.match(hydrate, /defineData\(DEFAULT_HYDRATE_STATE\)/)
        assert.match(app, /useData\(\)/)
        if (type === 'node') {
          assert.match(client, /defineEditor\(/)
          assert.match(client, /component: App/)
        } else assert.match(client, /<data.Provider value=\{store\}>/)
      }
      if (framework === 'vue') {
        assert.match(app, /useData\(\)/)
        assert.match(client, type === 'node' ? /defineEditor\(/ : /provide\(data.key/)
        assert.doesNotMatch(
          await readFile(join(dir, 'client/components/ConfigurationPanel.vue'), 'utf8'),
          /node-input-/,
        )
      }
    }
  })
}

test('mixed multi-entry package keeps config explicit and gives setup instructions', async t => {
  const root = await createTemporaryRoot(t, 'flowup-mixed-multi-')
  await gen(root, 'package', 'mixed-frameworks')
  const dir = join(root, 'mixed-frameworks')
  await linkFlowup(dir)
  assert.match(await readFile(join(dir, 'README.md'), 'utf8'), /packages\/ui-solid/)
  const vueResult = await gen(dir, 'add', 'node', 'vue-node', '--framework', 'vue', '--unocss')
  await gen(dir, 'add', 'node', 'solid-node', '--framework', 'solid', '--unocss')
  await gen(dir, 'add', 'plugin', 'solid-plugin', '--framework', 'solid', '--unocss')
  assert.match(vueResult.stdout, /pnpm install/)
  assert.match(vueResult.stdout, /flowup.config.ts/)
  assert.match(vueResult.stdout, /flowup.config.ts updated/)

  const packageJson = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
  assert.ok(packageJson.devDependencies.vue)
  assert.ok(packageJson.devDependencies['@vitejs/plugin-vue'])
  assert.ok(packageJson.devDependencies['solid-js'])
  assert.ok(packageJson.devDependencies.unocss)
  for (const path of ['entries/vue-node', 'entries/solid-node', 'entries/solid-plugin']) {
    await checkX18n(
      join(dir, path),
      path.split('/')[1],
      path.endsWith('node') ? '名称' : '显示名称',
    )
    const client = await readFile(
      join(dir, path, path === 'entries/vue-node' ? 'client/index.ts' : 'client/index.tsx'),
      'utf8',
    )
    assert.match(client, /import ['"]virtual:uno\.css['"]/)
    if (path !== 'entries/vue-node')
      assert.match(await readFile(join(dir, path, 'tsconfig.json'), 'utf8'), /jsxImportSource/)
    const { default: config } = await importGenerated(dir, path, 'x18n.config.ts')
    const root = path.split('/')[1]
    if (path.endsWith('node')) {
      await checkNodeConstants(join(dir, path), client, 'mixed-frameworks', root, root)
    } else {
      const constants = await importGenerated(dir, path, 'constant/index.ts')
      assert.equal(constants.PLUGIN_SCOPE, 'mixed-frameworks')
      assert.equal(constants.PLUGIN_NAME, root)
      assert.equal(constants.PLUGIN_I18N_ROOT, root)
    }
    assert.equal(config.resources[0].pattern, 'locales/{locale}/messages.json')
    const hydrate = await readFile(join(dir, path, 'client/hydrate.ts'), 'utf8')
    assert.ok(
      hydrate.includes(
        `createClientI18n(RED, ${path.endsWith('node') ? 'NODE_I18N_ROOT' : 'PLUGIN_I18N_ROOT'})`,
      ),
    )
    assert.match(hydrate, /export const \$t =/)
    assert.match(hydrate, /export const DEFAULT_HYDRATE_STATE/)
    await assert.rejects(readFile(join(dir, path, 'client/i18n.ts'), 'utf8'))
  }
  const config = await readFile(join(dir, 'flowup.config.ts'), 'utf8')
  assert.match(config, /'solid-plugin': \{ type: 'plugin', vite: .*solid\(/)
  assert.match(config, /'vue-node': \{ type: 'node', vite: .*vue\(/)
  assert.doesNotMatch(config, /readdirSync|readFileSync/)
  assert.match(config, /solid\(\{\s*include:/)
  assert.match(config, /presetFlowupWind4\(\{ scope \}\)/)
  assert.match(config, /@shared/)
  assert.match(packageJson.scripts.typecheck, /entries\/solid-node\/tsconfig\.json/)
  await transformWithOxc(config, 'flowup.config.ts')
})

test('Solid 2 form updates reach Node-RED before the next microtask', async () => {
  const adapter = new URL('../dist/client/solid.js', import.meta.url).href
  await execFileAsync(process.execPath, [
    '--conditions=browser',
    '--input-type=module',
    '-e',
    `
    import assert from 'node:assert/strict'
    import { createSolidHydrateStore } from '${adapter}'
    const store = createSolidHydrateStore({ name: 'default', count: 0 })
    store.hydrate({ name: 'loaded', count: 1 })
    assert.equal(store.refs.name[0](), 'loaded')
    store.refs.name[1]('edited')
    const target = {}
    store.commit(target)
    assert.deepEqual(target, { name: 'edited', count: 1 })
    store.refs.count[1](2)
    assert.equal(store.getSnapshot().count, 2)
    store.reset()
    assert.equal(store.state.count, 0)
  `,
  ])
})
