import { defineConfig } from 'tsdown'
import Raw from 'unplugin-raw/rolldown'

export default defineConfig([
  {
    entry: {
      index: './src/index.ts',
      x18n: './src/x18n.ts',
      internal: './src/internal.ts',
      client: './src/client/index.ts',
      'client/solid': './src/client/solid.ts',
      'client/vue': './src/client/vue.ts',
    },
    format: ['esm'],
    deps: { neverBundle: ['node-red'] },
    dts: true,
    outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
    plugins: [Raw()],
  },
  {
    entry: {
      'bin/flowup': './bin/flowup.ts',
    },
    format: ['esm'],
    dts: false,
    outExtensions: () => ({ js: '.js' }),
    plugins: [Raw()],
  },
])
