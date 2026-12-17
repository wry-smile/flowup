import type { Plugin, Rolldown } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

import type { FlowupClientHtmlEntryPluginOptions } from './client-html-entry'

type OutputAsset = Rolldown.OutputAsset

export const editorResourceDirectory = 'resources/flowup-editor'
export const editorEntryFileNames = `${editorResourceDirectory}/[name]-[hash].js`

export function flowupClientHtmlExternalEntryPlugin(
  options: FlowupClientHtmlEntryPluginOptions & { packageName: string },
): Plugin {
  let assetsDir: string
  const outputAssetsDirectory = options.resourceDirectory ?? editorResourceDirectory
  const resourceUrlPrefix = options.resourceUrlPrefix ?? 'flowup-editor'
  return {
    name: 'flowup-client-html-external-entry',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      assetsDir = config.build.assetsDir
    },
    generateBundle(_, bundle) {
      const templatePaths = options.templates ?? (options.template ? [options.template] : [])
      const template = templatePaths
        .map(file => {
          const templatePath = path.resolve(file)
          if (!existsSync(templatePath)) this.error(`Client template not found: ${templatePath}`)
          return readFileSync(templatePath, 'utf8').trim()
        })
        .join('\n\n')

      const entry = Object.values(bundle).find(
        (item): item is Rolldown.OutputChunk =>
          item.type === 'chunk' && item.isEntry && item.name === options.name,
      )
      if (!entry) this.error(`Client entry chunk not found: ${options.name}`)

      const { packageName } = options
      // Node-RED recognizes scoped module names by the literal @ in the URL.
      const modulePath = packageName
        .split('/')
        .map(segment => encodeURIComponent(segment).replace(/^%40/u, '@'))
        .join('/')
      const resourceUrl = (file: string) =>
        `resources/${modulePath}/${resourceUrlPrefix}/${path.posix
          .basename(file)
          .split('/')
          .map(encodeURIComponent)
          .join('/')}`

      const styles = Object.values(bundle)
        .filter(
          (item): item is OutputAsset => item.type === 'asset' && item.fileName.endsWith('.css'),
        )
        .filter(
          item =>
            item.fileName.startsWith(`${assetsDir}/`) ||
            !hasPreservedDirectory(item.fileName, options.preservedAssetDirectories ?? []),
        )
        .map(asset => {
          const file = asset.fileName.startsWith(`${assetsDir}/`)
            ? asset.fileName
            : `${outputAssetsDirectory}/${path.posix.basename(asset.fileName)}`
          if (file !== asset.fileName) {
            this.emitFile({ type: 'asset', fileName: file, source: asset.source })
            delete bundle[asset.fileName]
          }
          return `<link rel="stylesheet" href="${resourceUrl(file)}">`
        })

      // Node-RED waits for editor-relative script sources before it continues loading the palette.
      this.emitFile({
        type: 'asset',
        fileName: `${options.outputName ?? options.name}.html`,
        source: [...styles, `<script src="${resourceUrl(entry.fileName)}"></script>`, template]
          .filter(Boolean)
          .join('\n\n')
          .concat('\n'),
      })
    },
  }
}

function hasPreservedDirectory(fileName: string, directories: string[]): boolean {
  const pathSegments = fileName.replaceAll('\\', '/').split('/')
  return directories.some(directory => {
    const segment = directory.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/$/, '')
    return segment.length > 0 && pathSegments.includes(segment)
  })
}
