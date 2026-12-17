// @unocss-include
export const buttonBase =
  'inline-flex h-(--fui-button-height) items-center justify-center rounded-(--fui-radius) border px-3 text-[13px] disabled:cursor-not-allowed disabled:border-(--fui-border-soft) disabled:bg-(--fui-surface-muted) disabled:text-(--fui-text-disabled)'
export const variants = {
  default:
    'border-(--fui-border) bg-(--fui-surface) text-(--fui-text) hover:bg-(--fui-surface-hover) active:bg-(--fui-border-subtle)',
  primary: 'border-(--fui-accent-hover) bg-(--fui-accent) text-white hover:bg-(--fui-accent-hover)',
  danger:
    'border-(--fui-danger) bg-(--fui-surface) text-(--fui-danger) hover:bg-(--fui-danger-soft)',
}
export const iconButtonBase =
  'flex size-(--fui-button-height) items-center justify-center rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface) text-(--fui-text-muted) hover:bg-(--fui-surface-muted) disabled:opacity-50'
export const loadingBase = 'inline-flex items-center gap-2 text-[13px] text-(--fui-text-muted)'
export const tagBase = 'inline-flex rounded-[2px] border px-1.5 py-[2px] text-[11px]'
export const tabList =
  'flex items-end gap-1 border-b-2 border-(--fui-border-soft) bg-(--fui-surface-soft) pt-1 pr-1'
export const tabButton =
  'relative -mb-[2px] h-[36px] rounded-t-[3px] border border-b-0 px-4 text-[13px] transition-colors'
export const tabPanel =
  'min-h-[58px] border-x border-b border-(--fui-border-soft) bg-(--fui-surface) px-4 py-3 text-[13px] text-(--fui-text-muted)'
export const collapseRoot =
  'overflow-hidden rounded-(--fui-radius) border border-(--fui-border-soft)'
export const collapseHeader =
  'flex h-[36px] w-full items-center bg-(--fui-surface-soft) px-2.5 text-left text-[13px] font-medium hover:bg-(--fui-surface-hover)'
export const collapseExtra = 'ml-auto text-[11px] font-normal text-(--fui-text-subtle)'
export const collapseBody =
  'border-t border-(--fui-border-soft) p-4 text-[13px] text-(--fui-text-muted)'
