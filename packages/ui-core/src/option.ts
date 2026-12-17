export type OptionValue = string | number | boolean

export interface SelectOption<T extends OptionValue = OptionValue> {
  value: T
  label: string
  disabled?: boolean
}

export function filterOptions<O extends SelectOption>(options: readonly O[], query: string): O[] {
  const needle = query.trim().toLowerCase()
  return options.filter(option => option.label.toLowerCase().includes(needle))
}
export function toggleValue<T extends OptionValue>(selected: readonly T[], value: T): T[] {
  return selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value]
}
