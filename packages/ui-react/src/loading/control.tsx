import { loadingBase } from '../browser/action-styles'
import type { LoadingProps } from './types'
import { Icon } from '../icons'
export function Loading(props: LoadingProps) {
  return (
    <span role="status" className={`${loadingBase} ${props.className ?? ''}`}>
      <Icon name="spinner" className="size-4 animate-spin text-(--fui-text-muted)" />
      {props.label ?? 'Loading...'}
    </span>
  )
}
