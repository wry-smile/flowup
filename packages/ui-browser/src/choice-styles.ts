// @unocss-include
export const checkboxMark =
  'mr-2 flex size-[16px] shrink-0 items-center justify-center rounded-[2px] border border-(--fui-text-disabled) bg-(--fui-surface) peer-checked:border-(--fui-interactive) peer-checked:bg-(--fui-interactive)'
export const radioMark =
  'mr-2 flex size-[16px] shrink-0 items-center justify-center rounded-full border border-(--fui-text-disabled) bg-(--fui-surface) peer-checked:border-(--fui-interactive) peer-focus-visible:ring-1 peer-focus-visible:ring-(--fui-focus)'
export const segmentedGroup =
  'flex w-full min-w-0 items-stretch overflow-hidden rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface-soft)'
export function switchTrack(disabled?: boolean) {
  return `relative h-[20px] w-[36px] shrink-0 rounded-[10px] border bg-(--fui-border-soft) transition peer-focus-visible:ring-1 peer-focus-visible:ring-(--fui-text-subtle)/40 after:absolute after:top-[2px] after:left-[2px] after:size-[14px] after:rounded-full after:border-(--fui-text-disabled) after:bg-(--fui-surface) after:shadow-sm after:transition-transform after:content-[''] peer-checked:after:translate-x-[16px] ${disabled ? 'border-(--fui-border-soft) bg-(--fui-border-subtle) after:border-(--fui-border-soft) after:bg-(--fui-surface-soft)' : 'border-(--fui-text-disabled) peer-checked:border-(--fui-interactive) peer-checked:bg-(--fui-interactive)'}`
}
export function segmentButton(active: boolean, divider: boolean) {
  return `min-h-[31px] min-w-0 flex-1 whitespace-normal break-words px-2 py-1 text-[13px] leading-4 ${divider ? 'border-r border-(--fui-border-soft)' : ''} ${active ? 'bg-(--fui-surface) shadow-[inset_0_-2px_0_var(--fui-accent)]' : 'hover:bg-(--fui-surface)'}`
}
