// @unocss-include
export const textField =
  'h-(--fui-control-height) w-full min-w-0 rounded-(--fui-radius) border bg-(--fui-surface) px-2.5 pr-8 text-[14px] transition outline-none placeholder:text-(--fui-text-subtle) placeholder:opacity-100 hover:border-(--fui-text-subtle) focus:border-(--fui-interactive) focus:ring-1 focus:ring-(--fui-text-subtle)/30 disabled:cursor-not-allowed disabled:border-(--fui-border-soft) disabled:bg-(--fui-surface-muted) disabled:text-(--fui-text-disabled)'
export const clearText =
  'absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-(--fui-text-muted) opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:text-(--fui-text) focus-visible:opacity-100'
export const clearArea =
  'absolute top-2 right-2 flex size-5 items-center justify-center rounded text-(--fui-text-muted) opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:text-(--fui-text) focus-visible:opacity-100'
export const groupPrefix =
  'flex h-(--fui-control-height) shrink-0 items-center rounded-l-[3px] border border-r-0 border-(--fui-border) bg-(--fui-surface-muted) px-2.5 font-mono text-[12px] text-(--fui-text-muted)'
export const groupSuffix =
  'flex h-(--fui-control-height) items-center rounded-r-[3px] border border-l-0 border-(--fui-border) bg-(--fui-surface-muted) px-2.5 text-[12px] text-(--fui-text-muted)'
export const rangeField =
  'h-2 min-w-0 flex-1 cursor-pointer accent-(--fui-accent) disabled:cursor-not-allowed disabled:opacity-50'
export const rangeOutput =
  'min-w-[3.5rem] text-right text-[13px] text-(--fui-text-muted) tabular-nums'
export function areaField(status?: 'error' | 'warning') {
  return `w-full resize-y rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface) px-2.5 py-2 pr-8 text-[13px] leading-5 outline-none placeholder:text-(--fui-text-subtle) placeholder:opacity-100 hover:border-(--fui-text-subtle) focus:border-(--fui-interactive) focus:ring-1 focus:ring-(--fui-focus) disabled:bg-(--fui-surface-soft) ${status === 'error' ? 'border-(--fui-danger) focus:border-(--fui-danger) focus:ring-(--fui-danger)/20' : status === 'warning' ? 'border-(--fui-warning) focus:border-(--fui-warning) focus:ring-(--fui-warning)/30' : 'border-(--fui-border)'}`
}
export function groupField(status: 'error' | 'warning' | undefined, hasPrefix: boolean) {
  return `h-(--fui-control-height) min-w-0 flex-1 border border-(--fui-border) px-2.5 text-[14px] outline-none placeholder:text-(--fui-text-subtle) placeholder:opacity-100 hover:border-(--fui-text-subtle) focus:border-(--fui-interactive) ${status === 'error' ? 'border-(--fui-danger) focus:border-(--fui-danger)' : status === 'warning' ? 'border-(--fui-warning) focus:border-(--fui-warning)' : 'border-(--fui-border)'} ${hasPrefix ? 'rounded-r-[3px]' : 'rounded-(--fui-radius)'}`
}
