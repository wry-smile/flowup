export const TEMPLATE_DEPENDENCY_VERSIONS = {
  '@types/jquery': '^4.0.1',
  '@types/node': '^26.6.12',
  '@types/node-red': '^1.3.5',
  'node-red': '^5.0.10',
  '@vitejs/plugin-vue': '^6.1.1',
  'solid-js': '^2.0.5',
  '@solidjs/vite-plugin': '^3.0.1',
  '@solidjs/web': '^2.0.5',
  unocss: '^66.14.0',
  typescript: '^6.0.3',
  vite: '^8.4.2',
  vue: '^3.5.47',
} as const

export function getBaseTemplateDevDependencies(flowupSpecifier: string): string[] {
  return [
    `    "@types/jquery": "${TEMPLATE_DEPENDENCY_VERSIONS['@types/jquery']}"`,
    `    "@types/node": "${TEMPLATE_DEPENDENCY_VERSIONS['@types/node']}"`,
    `    "@types/node-red": "${TEMPLATE_DEPENDENCY_VERSIONS['@types/node-red']}"`,
    `    "@wry-smile/flowup": "${flowupSpecifier}"`,
    `    "node-red": "${TEMPLATE_DEPENDENCY_VERSIONS['node-red']}"`,
    `    "typescript": "${TEMPLATE_DEPENDENCY_VERSIONS.typescript}"`,
    `    "vite": "${TEMPLATE_DEPENDENCY_VERSIONS.vite}"`,
  ]
}
