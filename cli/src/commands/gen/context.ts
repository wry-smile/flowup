import type { LocaleCode } from './locale'
import { toProperCase } from '../../share/paths'

export const clientFrameworks = ['solid', 'vue'] as const
export type ClientFramework = (typeof clientFrameworks)[number]
export function isClientFramework(value: string): value is ClientFramework {
  return clientFrameworks.some(framework => framework === value)
}

export interface TemplateContext {
  name: string
  messageFile: string
  scope: string
  properName: string
  locales: LocaleCode[]
  flowupVersion: string
  flowupSpecifier: string
  clientFramework: ClientFramework
  solid: boolean
  unocss: boolean
}

export type FileMap = Record<string, string>

export interface CreateContextOptions {
  name: string
  multiEntry?: boolean
  scope?: string
  locales: LocaleCode[]
  flowupVersion: string
  clientFramework?: ClientFramework
  unocss?: boolean
}

export function createContext(opts: CreateContextOptions): TemplateContext {
  const clientFramework = opts.clientFramework ?? 'solid'

  return {
    name: opts.name,
    messageFile: opts.multiEntry ? 'messages.json' : opts.name + '.json',
    scope: opts.scope ?? opts.name,
    properName: toProperCase(opts.name),
    locales: opts.locales,
    flowupVersion: opts.flowupVersion,
    flowupSpecifier: `^${opts.flowupVersion}`,
    clientFramework,
    solid: clientFramework === 'solid',
    unocss: opts.unocss ?? false,
  }
}
