interface X18nCommonOptions {
  sourceLocale?: string
  /** Translation function names used by the editor. */
  callee?: string | string[]
}

export type FlowupX18nOptions = X18nCommonOptions &
  (
    | {
        /** Top-level JSON key passed to createClientI18n. */
        root: string
        filename?: string
      }
    | {
        /** Resolve a shared locale file's message root by entry-relative source path. */
        root: (path: string) => string
        filename: string
      }
  )

/** Let x18n edit short keys while keeping the Node-RED message root on disk. */
export function defineX18nConfig({
  root,
  sourceLocale = 'en-US',
  filename = root + '.json',
  callee = '$t',
}: FlowupX18nOptions) {
  const plugin =
    typeof root === 'string'
      ? {
          transformResource: {
            read: (tree: Record<string, unknown>) => tree[root] ?? {},
            toStored: (path: readonly string[]) => [root, ...path],
          },
        }
      : {
          // Keep all roots in the resource index when one entry registers several nodes.
          normalizeKey: (key: string, context: { path: string }) => root(context.path) + '.' + key,
        }
  return {
    sourceLocale,
    resources: [{ pattern: 'locales/{locale}/' + filename }],
    usage: {
      include: ['client/**/*', 'constant/index.ts'],
      calls: [{ callee }],
    },
    plugins: [{ name: 'flowup:message-root', ...plugin }],
  }
}
