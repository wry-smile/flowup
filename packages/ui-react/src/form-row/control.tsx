import type { ReactNode } from 'react'
export interface FormRowProps {
  children?: ReactNode
  label: string
  htmlFor?: string
  labelClass?: string
  layout?: 'horizontal' | 'vertical'
  required?: boolean
  error?: string
}
export function FormRow(props: FormRowProps) {
  const Label = props.htmlFor ? 'label' : 'div'
  const vertical = props.layout === 'vertical'
  return (
    <div
      className={`w-full min-w-0 ${
        vertical
          ? 'flex min-w-0 flex-col gap-1'
          : 'grid grid-cols-[140px_minmax(0,1fr)] items-start gap-3 max-sm:grid-cols-[100px_minmax(0,1fr)]'
      }`}
    >
      <Label
        htmlFor={props.htmlFor}
        className={`${vertical ? 'min-h-0' : 'flex min-h-(--fui-control-height) items-center'} text-[13px] font-medium text-(--fui-text-muted) ${props.labelClass ?? ''}`}
      >
        <span>
          {props.label}
          {props.required && (
            <span className="ml-1 text-(--fui-danger)" aria-hidden="true">
              *
            </span>
          )}
        </span>
      </Label>
      <div className="w-full min-w-0">
        {props.children}
        {props.error && (
          <div className="mt-1 text-xs text-(--fui-danger)" role="alert">
            {props.error}
          </div>
        )}
      </div>
    </div>
  )
}
