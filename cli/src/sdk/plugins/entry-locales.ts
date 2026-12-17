import type { Plugin } from 'vite'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

export function flowupEntryLocalesPlugin(
  name: string,
  sourceDirectory: string,
  outputDirectory: string,
): Plugin {
  return {
    name: 'flowup-entry-locales',
    apply: 'build',
    generateBundle() {
      if (!existsSync(sourceDirectory) || lstatSync(sourceDirectory).isSymbolicLink()) return
      for (const locale of readdirSync(sourceDirectory, { withFileTypes: true })) {
        if (!locale.isDirectory()) continue
        const directory = path.join(sourceDirectory, locale.name)
        const messages: Record<string, unknown> = {}
        const help: string[] = []
        for (const file of readdirSync(directory).sort()) {
          const source = path.join(directory, file)
          if (!lstatSync(source).isFile()) continue
          if (file.endsWith('.json')) {
            const catalog = JSON.parse(readFileSync(source, 'utf8')) as Record<string, unknown>
            for (const [key, value] of Object.entries(catalog)) {
              if (Object.hasOwn(messages, key))
                throw new Error(`Duplicate locale key ${key} while building ${name}/${locale.name}`)
              messages[key] = value
            }
          } else if (file.endsWith('.html')) {
            help.push(readFileSync(source, 'utf8').trim())
          }
        }
        if (Object.keys(messages).length)
          this.emitFile({
            type: 'asset',
            fileName: path.posix.join(outputDirectory, 'locales', locale.name, `${name}.json`),
            source: `${JSON.stringify(messages, null, 2)}\n`,
          })
        if (help.length)
          this.emitFile({
            type: 'asset',
            fileName: path.posix.join(outputDirectory, 'locales', locale.name, `${name}.html`),
            source: `${help.join('\n')}\n`,
          })
      }
    },
  }
}
