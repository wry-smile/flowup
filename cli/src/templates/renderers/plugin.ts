import { createGenerator } from '@unocss/core'
import type { FileMap, TemplateContext } from '../../commands/gen/context'
import { renderEta } from './eta'
import pluginTypesTemplate from '../files/plugin/types/index.ts.eta?raw'
import pluginRuntimeTemplate from '../files/plugin/runtime/index.ts.eta?raw'
import pluginConstantsTemplate from '../files/plugin/constant/index.ts.eta?raw'
import pluginPackageTemplate from '../files/plugin/package.json.eta?raw'
import pluginViteConfigTemplate from '../files/plugin/flowup.config.ts.eta?raw'
import gitignoreTemplate from '../files/shared/gitignore.eta?raw'
import iconsReadmeTemplate from '../files/shared/icons/README.md.eta?raw'
import resourcesReadmeTemplate from '../files/shared/resources/README.md.eta?raw'
import tsconfigRootTemplate from '../files/shared/tsconfig-root.json.eta?raw'
import tsconfigAppTemplate from '../files/shared/tsconfig-app.json.eta?raw'
import tsconfigNodeTemplate from '../files/shared/tsconfig-node.json.eta?raw'
import globalsTemplate from '../files/shared/types/globals.d.ts.eta?raw'
import editorTemplate from '../files/shared/client/editor.html.eta?raw'
import localeTemplate from '../files/shared/locales/plugin.json.eta?raw'
import { renderX18n } from './x18n'
import readmeTemplate from '../files/plugin/README.md.eta?raw'
import {
  getFrameworkDevDependencies,
  getClientEntryPath,
  isSolidFramework,
  isVueFramework,
} from './client/framework'
import { getBaseTemplateDevDependencies } from './dependency-versions'
import { renderMitLicense } from './license'
import { renderShowcaseAssets } from './client/assets'
import { renderSolidPluginClient, renderSolidPluginFiles } from './client/plugin/solid'
import { renderVuePluginClient, renderVuePluginFiles } from './client/plugin/vue'
import { presetFlowupWind4 } from '../../sdk/preset-flowup-unocss-wind4'

export async function pluginTemplate(ctx: TemplateContext): Promise<FileMap> {
  const files: FileMap = {
    '.gitignore': renderEta(gitignoreTemplate, {}),
    'package.json': renderPackageJson(ctx),
    LICENSE: renderMitLicense(),
    'flowup.config.ts': renderViteConfig(ctx),
    'tsconfig.json': renderTsconfigRoot(),
    'tsconfig.app.json': renderTsconfigApp(ctx),
    'tsconfig.node.json': renderTsconfigNode(),
    'constant/index.ts': renderConstants(ctx),
    'types/index.ts': renderTypes(ctx),
    'runtime/index.ts': renderRuntime(ctx),
    [getClientEntryPath(ctx)]: renderClientEntry(ctx),
    'client/editor.html': renderEditorHtml(ctx),
    ...renderFrameworkFiles(ctx),
    'types/globals.d.ts': renderClientGlobals(),
    'icons/README.md': renderIconsReadme(),
    'resources/README.md': renderResourcesReadme(),
    ...renderShowcaseAssets(ctx),
    ...ctx.locales.reduce<FileMap>((acc, locale) => {
      acc[`locales/${locale}/${ctx.messageFile}`] = renderLocaleJson(ctx, locale)
      return acc
    }, {}),
    'x18n.config.ts': renderX18n(ctx, 'plugin'),
    'README.md': renderReadme(ctx),
  }

  if (!ctx.unocss) {
    const uno = await createGenerator({ presets: [presetFlowupWind4({ scope: ctx.scope })] })
    const source = Object.entries(files)
      .filter(([path]) => path.startsWith('client/') && !path.endsWith('.css'))
      .map(([, content]) => content)
      .join('\n')
    const generated = await uno.generate(source)
    files['client/config-panel.css'] = generated.css
  }

  return files
}

function renderIconsReadme(): string {
  return renderEta(iconsReadmeTemplate, { plugin: true })
}

function renderResourcesReadme(): string {
  return renderEta(resourcesReadmeTemplate, {})
}

function renderPackageJson(ctx: TemplateContext): string {
  const devDependencies = [
    ...getBaseTemplateDevDependencies(ctx.flowupSpecifier),
    ...getFrameworkDevDependencies(ctx),
  ].join(',\n')

  return renderEta(pluginPackageTemplate, { ctx, dependencies: devDependencies })
}

function renderViteConfig(ctx: TemplateContext): string {
  return renderEta(pluginViteConfigTemplate, { ctx, clientEntry: getClientEntryPath(ctx) })
}

function renderTsconfigRoot(): string {
  return renderEta(tsconfigRootTemplate, {})
}

function renderTsconfigApp(ctx: TemplateContext): string {
  return renderEta(tsconfigAppTemplate, {
    jsx: isSolidFramework(ctx),
    jsxImportSource: isSolidFramework(ctx) ? '@solidjs/web' : '',
  })
}

function renderTsconfigNode(): string {
  return renderEta(tsconfigNodeTemplate, {})
}

function renderConstants(ctx: TemplateContext): string {
  return renderEta(pluginConstantsTemplate, { ctx })
}

function renderTypes(ctx: TemplateContext): string {
  return renderEta(pluginTypesTemplate, { ctx })
}

function renderRuntime(ctx: TemplateContext): string {
  return renderEta(pluginRuntimeTemplate, { ctx })
}

function renderClientEntry(ctx: TemplateContext): string {
  if (isVueFramework(ctx)) return renderVuePluginClient(ctx)
  return renderSolidPluginClient(ctx)
}

function renderEditorHtml(ctx: TemplateContext): string {
  return renderEta(editorTemplate, { ctx, kind: 'plugin' })
}

function renderFrameworkFiles(ctx: TemplateContext): FileMap {
  if (isVueFramework(ctx)) return renderVuePluginFiles(ctx)
  return renderSolidPluginFiles(ctx)
}

function renderClientGlobals(): string {
  return renderEta(globalsTemplate, {})
}

function renderLocaleJson(ctx: TemplateContext, locale: string): string {
  return renderEta(localeTemplate, { name: ctx.name, chinese: locale === 'zh-CN' })
}

function renderReadme(ctx: TemplateContext): string {
  return renderEta(readmeTemplate, { ctx })
}
