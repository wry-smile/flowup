import type { TemplateContext } from '../../../commands/gen/context'
import { renderEta } from '../eta'
import editorContentTemplate from '../../files/shared/client/editor-content.html.eta?raw'
import { TEMPLATE_DEPENDENCY_VERSIONS } from '../dependency-versions'

export function isVueFramework(ctx: TemplateContext): boolean {
  return ctx.clientFramework === 'vue'
}

export function isSolidFramework(ctx: TemplateContext): boolean {
  return ctx.clientFramework === 'solid'
}

export function getClientEntryPath(ctx: TemplateContext): string {
  return isSolidFramework(ctx) ? 'client/index.tsx' : 'client/index.ts'
}

export function getFrameworkDevDependencies(ctx: TemplateContext): string[] {
  const devDependencies: string[] = []

  if (isVueFramework(ctx)) {
    devDependencies.push(
      `    "@vitejs/plugin-vue": "${TEMPLATE_DEPENDENCY_VERSIONS['@vitejs/plugin-vue']}"`,
    )
    devDependencies.push(`    "vue": "${TEMPLATE_DEPENDENCY_VERSIONS.vue}"`)
  }

  if (isSolidFramework(ctx)) {
    devDependencies.push(`    "@solidjs/web": "${TEMPLATE_DEPENDENCY_VERSIONS['@solidjs/web']}"`)
    devDependencies.push(`    "solid-js": "${TEMPLATE_DEPENDENCY_VERSIONS['solid-js']}"`)
    devDependencies.push(
      `    "@solidjs/vite-plugin": "${TEMPLATE_DEPENDENCY_VERSIONS['@solidjs/vite-plugin']}"`,
    )
  }

  if (ctx.unocss) {
    devDependencies.push(`    "unocss": "${TEMPLATE_DEPENDENCY_VERSIONS.unocss}"`)
  }

  return devDependencies
}

export function renderFrameworkEditorContent(ctx: TemplateContext): string {
  return renderEta(editorContentTemplate, { ctx })
}
