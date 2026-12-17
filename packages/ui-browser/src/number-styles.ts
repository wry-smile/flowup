// @unocss-include
export const numberWrapper =
  'group relative flex h-(--fui-control-height) overflow-hidden rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface) transition focus-within:border-(--fui-interactive) focus-within:ring-1 focus-within:ring-(--fui-focus) hover:border-(--fui-text-subtle) has-[:disabled]:border-(--fui-border-soft) has-[:disabled]:bg-(--fui-surface-muted)'
export const numberField =
  'h-full min-w-0 flex-1 [appearance:textfield] rounded-none border-0 bg-transparent px-2.5 pr-8 text-[14px] shadow-none outline-none disabled:text-(--fui-text-disabled) [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
export const numberClear =
  'absolute top-1/2 right-[30px] flex size-5 -translate-y-1/2 items-center justify-center rounded text-(--fui-text-muted) opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:text-(--fui-text) focus-visible:opacity-100'
export const stepUpButton =
  'flex min-h-0 flex-1 items-center justify-center border-b border-(--fui-border-soft) text-(--fui-text-muted) hover:bg-(--fui-surface-muted) active:bg-(--fui-border-soft) disabled:cursor-not-allowed disabled:text-(--fui-border)'
export const stepDownButton =
  'flex min-h-0 flex-1 items-center justify-center text-(--fui-text-muted) hover:bg-(--fui-surface-muted) active:bg-(--fui-border-soft) disabled:cursor-not-allowed disabled:text-(--fui-border)'
