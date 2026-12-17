import { tooltipPanel } from '../browser/overlay-styles'
import { useId } from 'react'

import type { TooltipProps } from './types'

const placementClass = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
  left: 'top-1/2 right-full mr-2 -translate-y-1/2',
  right: 'top-1/2 left-full ml-2 -translate-y-1/2',
} as const

export function Tooltip(props: TooltipProps) {
  const id = useId()

  return (
    <span className="group relative inline-flex max-w-full">
      <span aria-describedby={id} className="inline-flex max-w-full">
        {props.children}
      </span>
      <span
        id={id}
        role="tooltip"
        className={`${tooltipPanel} ${placementClass[props.placement ?? 'top']}`}
      >
        {props.content}
      </span>
    </span>
  )
}
