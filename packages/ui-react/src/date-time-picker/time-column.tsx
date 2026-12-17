import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { pad } from '../core/date'
export function TimeScrollColumn(columnProps: {
  label: string
  value: string
  minValue: number | (() => number)
  maxValue: number | (() => number)
  disabled: boolean
  onValue: (value: string) => void
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const minValue = () =>
    typeof columnProps.minValue === 'function' ? columnProps.minValue() : columnProps.minValue
  const maxValue = () =>
    typeof columnProps.maxValue === 'function' ? columnProps.maxValue() : columnProps.maxValue
  const values = () =>
    Array.from({ length: maxValue() - minValue() + 1 }, (_, valueIndex) =>
      pad(minValue() + valueIndex),
    )
  const rowHeight = 32
  const columnHeight = 160
  const columnPadding = (columnHeight - rowHeight) / 2
  const [centerIndex, setCenterIndex] = useState(Number(columnProps.value) || 0)

  const minimum = minValue(),
    maximum = maxValue()
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    const selected = Math.max(minimum, Math.min(maximum, Number(columnProps.value) || 0))
    if (scroller) {
      setCenterIndex(selected)
      scroller.scrollTop = (selected - minimum) * rowHeight
    }
  }, [columnProps.value, minimum, maximum])
  function updateFromScroll() {
    const scroller = scrollRef.current
    if (!scroller || columnProps.disabled) return
    const selected = Math.min(
      maximum,
      minimum + Math.max(0, Math.round(scroller.scrollTop / rowHeight)),
    )
    if (selected !== centerIndex) {
      setCenterIndex(selected)
      columnProps.onValue(pad(selected))
    }
  }
  function handleKeyDown(event: KeyboardEvent) {
    if (columnProps.disabled) return
    const current = centerIndex
    const minimum = minValue()
    const maximum = maxValue()
    let next: number | undefined
    if (event.key === 'ArrowUp') next = Math.max(minimum, current - 1)
    else if (event.key === 'ArrowDown') next = Math.min(maximum, current + 1)
    else if (event.key === 'Home') next = minimum
    else if (event.key === 'End') next = maximum
    if (next === undefined) return
    event.preventDefault()
    columnProps.onValue(pad(next))
  }

  return (
    <div
      className={`relative min-w-0 overflow-hidden rounded-(--fui-radius) border border-(--fui-border) bg-(--fui-surface) ${columnProps.disabled ? 'opacity-60' : ''}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-0 h-8 -translate-y-1/2 border-y border-(--fui-border) bg-(--fui-surface-selected)"
      />
      <div
        ref={scrollRef}
        role="spinbutton"
        aria-label={columnProps.label}
        aria-valuemin={minValue()}
        aria-valuemax={maxValue()}
        aria-valuenow={centerIndex}
        aria-disabled={columnProps.disabled ? 'true' : 'false'}
        tabIndex={columnProps.disabled ? -1 : 0}
        onScroll={updateFromScroll}
        onKeyDown={handleKeyDown}
        style={{
          height: `${columnHeight}px`,
          paddingTop: `${columnPadding}px`,
          paddingBottom: `${columnPadding}px`,
          boxSizing: 'border-box',
        }}
        className={`relative z-[1] snap-y snap-mandatory [scrollbar-width:none] overflow-y-auto overscroll-contain px-1 text-center text-sm text-(--fui-text-muted) outline-none focus-visible:ring-2 focus-visible:ring-(--fui-focus) [&::-webkit-scrollbar]:hidden ${columnProps.disabled ? 'pointer-events-none' : ''}`}
      >
        {values().map(value => (
          <div
            key={value}
            aria-hidden="true"
            className={`flex h-8 shrink-0 snap-center snap-always items-center justify-center ${Number(value) === centerIndex ? 'font-bold text-(--fui-text)' : ''}`}
          >
            {value}
          </div>
        ))}
      </div>
    </div>
  )
}
