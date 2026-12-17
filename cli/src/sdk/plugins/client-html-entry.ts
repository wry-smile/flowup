import type { Plugin, Rolldown } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

type OutputAsset = Rolldown.OutputAsset
type OutputBundle = Rolldown.OutputBundle
type OutputChunk = Rolldown.OutputChunk

export interface FlowupClientHtmlEntryPluginOptions {
  name: string
  outputName?: string
  resourceDirectory?: string
  resourceUrlPrefix?: string
  template?: string
  templates?: string[]
  preservedAssetDirectories?: string[]
}

export function flowupClientHtmlEntryPlugin(options: FlowupClientHtmlEntryPluginOptions): Plugin {
  return {
    name: 'flowup-client-html-entry',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const templatePaths = options.templates ?? (options.template ? [options.template] : [])
      const template = templatePaths
        .map(file => {
          const templatePath = path.resolve(file)
          if (!existsSync(templatePath)) this.error(`Client template not found: ${templatePath}`)
          return readFileSync(templatePath, 'utf8').trim()
        })
        .join('\n\n')
      const entryChunk = findEntryChunk(bundle, options.name)
      if (!entryChunk) {
        this.error(`Client entry chunk not found: ${options.name}`)
      }

      const cssAssets = findCssAssets(bundle, options.preservedAssetDirectories ?? [])
      const css = cssAssets.map(asset => sourceToString(asset.source)).join('\n')

      const html = [createStyleTag(css), createScriptTag(entryChunk?.code), template.trim()]
        .filter(Boolean)
        .join('\n\n')
        .concat('\n')

      this.emitFile({
        type: 'asset',
        fileName: `${options.outputName ?? options.name}.html`,
        source: html,
      })

      if (entryChunk?.fileName) delete bundle[entryChunk.fileName]
      for (const asset of cssAssets) {
        delete bundle[asset.fileName]
      }
    },
  }
}

function findEntryChunk(bundle: OutputBundle, entryName: string): OutputChunk | undefined {
  return Object.values(bundle).find(
    (item): item is OutputChunk => item.type === 'chunk' && item.isEntry && item.name === entryName,
  )
}

function findCssAssets(bundle: OutputBundle, preservedAssetDirectories: string[]): OutputAsset[] {
  return Object.values(bundle)
    .filter((item): item is OutputAsset => item.type === 'asset' && item.fileName.endsWith('.css'))
    .filter(item => !hasPreservedDirectory(item.fileName, preservedAssetDirectories))
}

function hasPreservedDirectory(fileName: string, directories: string[]): boolean {
  const pathSegments = fileName.replaceAll('\\', '/').split('/')
  return directories.some(directory => {
    const segment = directory.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/$/, '')
    return segment.length > 0 && pathSegments.includes(segment)
  })
}

function createScriptTag(code: string = ''): string {
  return ['<script>', code.replace(/<\/script/giu, '<\\/script'), '</script>'].join('\n')
}

function createStyleTag(css: string): string {
  if (!css) return ''

  return ['<style>', css.replace(/<\/style/giu, '<\\/style'), '</style>'].join('\n')
}

function sourceToString(source: string | Uint8Array): string {
  return typeof source === 'string' ? source : new TextDecoder().decode(source)
}
