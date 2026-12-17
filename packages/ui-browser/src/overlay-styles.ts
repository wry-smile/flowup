// @unocss-include
export const dialogBackdrop = 'fixed inset-0 z-[99999] flex items-center justify-center bg-black/35'
export const dialogPanel = 'flex w-full flex-col overflow-hidden bg-(--fui-surface)'
export const overlayHeader =
  'flex h-(--fui-header-height) shrink-0 items-center border-b border-(--fui-border-soft) bg-(--fui-surface-soft) px-4'
export const fullscreenButton =
  'flex size-6 cursor-pointer items-center justify-center text-(--fui-interactive) hover:text-(--fui-text)'
export const dialogClose =
  'cursor-pointer text-[20px] leading-none text-(--fui-interactive) hover:text-(--fui-text)'
export const overlayFooter =
  'flex shrink-0 justify-end gap-2 border-t border-(--fui-border-soft) bg-(--fui-surface-soft) px-4 py-3'
export const drawerPanel =
  'absolute inset-y-0 right-0 flex w-full max-w-[480px] flex-col border-l border-(--fui-text-subtle) bg-(--fui-surface) shadow-[-8px_0_30px_rgba(0,0,0,.2)]'
export const drawerClose =
  'ml-auto text-[20px] leading-none text-(--fui-interactive) hover:text-(--fui-text)'
export const popoverPanel =
  'fixed z-50 w-72 max-w-[calc(100vw-1rem)] rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface) p-3 text-(--fui-text) shadow-[0_3px_10px_rgba(0,0,0,.16)]'
export const tooltipPanel =
  'pointer-events-none invisible absolute z-50 w-max max-w-[240px] rounded-(--fui-radius) bg-(--fui-text) px-2 py-1 text-[12px] text-(--fui-surface) opacity-0 shadow-md transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100'
