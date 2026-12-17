import type { ControlStatus, ValueProps } from './control'
import type { OptionValue } from './option'
export interface TreeOption<T extends OptionValue = OptionValue> {
  label: string
  value: T
  children?: readonly TreeOption<T>[]
  expanded?: boolean
  disabled?: boolean
}
export function treeHasMatch(option: TreeOption, parent: string, query: string): boolean {
  const path = parent ? `${parent} / ${option.label}` : option.label
  return (
    path.toLowerCase().includes(query) ||
    (option.children?.some(child => treeHasMatch(child, path, query)) ?? false)
  )
}
export function findPathByValue(
  options: readonly TreeOption[],
  value: OptionValue | null,
  parent = '',
): string | undefined {
  for (const option of options) {
    const path = parent ? `${parent} / ${option.label}` : option.label
    if (option.value === value) return path
    const childPath = findPathByValue(option.children ?? [], value, path)
    if (childPath) return childPath
  }
}
export function collectExpanded(
  options: readonly TreeOption[],
  selectedPath: string,
  parent = '',
): string[] {
  const paths: string[] = []
  for (const option of options) {
    const path = parent ? `${parent} / ${option.label}` : option.label
    const selectedAncestor = selectedPath.startsWith(`${path} / `)
    if (option.children?.length && (option.expanded || selectedAncestor)) paths.push(path)
    paths.push(...collectExpanded(option.children ?? [], selectedPath, path))
  }
  return paths
}
export interface TreeSelectProps<T extends OptionValue = OptionValue> extends ValueProps<T | null> {
  id?: string
  options: readonly TreeOption<T>[]
  placeholder?: string
  filterPlaceholder?: string
  emptyLabel?: string
  loading?: boolean
  loadingLabel?: string
  disabled?: boolean
  clearable?: boolean
  clearLabel?: string
  onClear?: () => void
  onSelect?: (option: TreeOption<T>) => void
  expandMode?: 'multiple' | 'accordion'
  allowBranchSelection?: boolean
  status?: ControlStatus
}
