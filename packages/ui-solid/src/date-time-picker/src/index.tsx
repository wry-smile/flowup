import {
  dateHeading,
  dateNav,
  timeHeading,
  dateFooter,
  dateBack,
  dateDone,
  dateTrigger,
  datePanel,
  timeContainer,
} from '../../browser/date-styles'
import {
  pad,
  dateString,
  asRange,
  datePart,
  timePart,
  combine,
  parseDate,
  monthLabel,
} from '../../core/date'
import { TimeScrollColumn } from './time-column'
import { createValue } from '../../shared/value'
import { createOverlay } from '../../shared/overlay'
import { For, Show, createEffect, createSignal } from 'solid-js'
import { Portal } from '@solidjs/web'
import { autoUpdate, computePosition, flip, offset } from '@floating-ui/dom'

import type { DateTimePickerProps, DateTimeValue } from './types'

const weekdays = ['一', '二', '三', '四', '五', '六', '日']
const dateButtonClass =
  'flex items-center justify-center rounded-(--fui-radius) text-(--fui-text) hover:bg-(--fui-surface-hover) focus-visible:outline-2 focus-visible:outline-(--fui-interactive)'
const calendarPanelWidth = 'w-[296px]'
const timePanelWidth = 'w-[296px]'
const pairedPanelWidth = 'w-[592px]'

export function DateTimePicker(props: DateTimePickerProps) {
  const [committedValue, change] = createValue<DateTimeValue | null>(props, null)
  const [draftValue, setDraftValue] = createSignal<DateTimeValue>('')
  const [open, setOpen] = createSignal(false)
  const [rangeStep, setRangeStep] = createSignal<'start' | 'end'>('start')
  const [view, setView] = createSignal(new Date())
  const [panelElement, setPanelElement] = createSignal<HTMLDivElement>()
  let trigger!: HTMLButtonElement
  const mode = () => props.mode ?? 'datetime'
  const isRange = () =>
    mode() === 'date-range' || mode() === 'datetime-range' || mode() === 'time-range'
  const hasDatePanel = () => mode() !== 'time' && mode() !== 'time-range'
  const hasTimePanel = () => mode() !== 'date' && mode() !== 'date-range'
  const hasPairedPanels = () => mode() === 'datetime' || mode() === 'datetime-range'
  const panelWidth = () => {
    if (hasPairedPanels() || mode() === 'time-range') return pairedPanelWidth
    return hasDatePanel() ? calendarPanelWidth : timePanelWidth
  }

  const currentValue = () => draftValue()
  const rangeValue = () => asRange(currentValue())
  const committedRangeValue = () => asRange(committedValue())
  const singleValue = (): string => {
    const value = currentValue()
    return typeof value === 'string' ? value : ''
  }
  const committedSingleValue = (): string => {
    const value = committedValue()
    return typeof value === 'string' ? value : ''
  }

  function stage(value: DateTimeValue) {
    setDraftValue(value)
  }

  function updateRangeEndpoint(endpoint: 'start' | 'end', value: string) {
    stage({ ...rangeValue(), [endpoint]: value })
  }

  function commitDraft() {
    const value = draftValue()
    change(value === '' ? null : value)
    setOpen(false)
  }

  function openPicker() {
    const value = committedValue()
    setDraftValue(value ?? '')
    setRangeStep('start')
    const anchorDate = isRange() ? asRange(value).start : committedSingleValue()
    const date = parseDate(datePart(anchorDate)) ?? new Date()
    setView(new Date(date.getFullYear(), date.getMonth(), 1))
    setOpen(true)
  }

  function selectDate(date: Date) {
    const selected = dateString(date)
    if (mode() === 'datetime-range') {
      const range = rangeValue()
      const endpoint = rangeStep()
      const existing = range[endpoint]
      updateRangeEndpoint(endpoint, combine(selected, timePart(existing)))
      return
    }
    if (!isRange()) {
      if (mode() === 'date') {
        stage(selected)
      } else {
        stage(combine(selected, timePart(singleValue())))
      }
      return
    }

    const range = rangeValue()
    if (!range.start || range.end) {
      stage({
        start: mode() === 'datetime-range' ? combine(selected, '00:00:00') : selected,
        end: '',
      })
      return
    }

    const firstDate = datePart(range.start)
    if (selected < firstDate) {
      stage({
        start: mode() === 'datetime-range' ? combine(selected, '00:00:00') : selected,
        end: range.start,
      })
    } else {
      stage({
        start: range.start,
        end: mode() === 'datetime-range' ? combine(selected, '00:00:00') : selected,
      })
    }
  }

  function changeTime(value: string, endpoint?: 'start' | 'end') {
    if (mode() === 'time') {
      stage(value.length === 5 ? `${value}:00` : value)
      return
    }
    if (mode() === 'datetime') {
      stage(combine(datePart(singleValue()), value))
      return
    }
    if (mode() === 'datetime-range') {
      const range = rangeValue()
      const currentEndpoint = endpoint ?? rangeStep()
      const current = range[currentEndpoint]
      const date = datePart(current) || dateString(new Date())
      updateRangeEndpoint(currentEndpoint, combine(date, value))
      return
    }
    if (mode() === 'time-range' && endpoint) {
      updateRangeEndpoint(endpoint, value)
    }
  }

  function changeTimePart(
    source: string,
    index: number,
    nextValue: string,
    endpoint?: 'start' | 'end',
  ) {
    const parts = timePart(source).split(':')
    const number = Number(nextValue.slice(-2))
    if (!Number.isFinite(number)) return
    const max =
      index === 0
        ? mode() === 'time-range' && endpoint === 'end'
          ? 24
          : 23
        : mode() === 'time-range' && endpoint === 'end' && parts[0] === '24'
          ? 0
          : 59
    parts[index] = pad(Math.max(0, Math.min(max, number)))
    if (index === 0 && parts[0] === '24') {
      parts[1] = '00'
      parts[2] = '00'
    }
    changeTime(parts.join(':'), endpoint)
  }

  function TimeFields(fieldProps: { value: () => string; endpoint?: 'start' | 'end' }) {
    const segments = ['Hour', 'Minute', 'Second']
    return (
      <div class="grid grid-cols-3 gap-1" aria-label="Time">
        <For each={segments}>
          {(part, index) => (
            <TimeScrollColumn
              label={part}
              value={timePart(fieldProps.value()).split(':')[index()]}
              minValue={0}
              maxValue={() => {
                if (index() === 0)
                  return mode() === 'time-range' && fieldProps.endpoint === 'end' ? 24 : 23
                return mode() === 'time-range' &&
                  fieldProps.endpoint === 'end' &&
                  fieldProps.value().slice(0, 2) === '24'
                  ? 0
                  : 59
              }}
              disabled={props.disabled || (Boolean(fieldProps.endpoint) && !fieldProps.value())}
              onValue={nextValue =>
                changeTimePart(fieldProps.value(), index(), nextValue, fieldProps.endpoint)
              }
            />
          )}
        </For>
      </div>
    )
  }

  function labelFor(value: string): string {
    if (!value) return ''
    if (mode() === 'time') return value
    if (mode() === 'time-range') return value
    const date = datePart(value)
    const time = timePart(value)
    return mode() === 'datetime' || mode() === 'datetime-range' ? `${date} ${time}` : date
  }

  const calendarDates = () => {
    const first = view()
    const start = new Date(first.getFullYear(), first.getMonth(), 1)
    const mondayOffset = (start.getDay() + 6) % 7
    const gridStart = new Date(start.getFullYear(), start.getMonth(), 1 - mondayOffset)
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart)
      date.setDate(gridStart.getDate() + index)
      return date
    })
  }

  const dateDisabled = (date: Date) => {
    const current = dateString(date)
    return (
      (props.min && current < datePart(props.min)) || (props.max && current > datePart(props.max))
    )
  }

  const dateSelected = (date: Date) => {
    const current = dateString(date)
    if (!isRange()) return datePart(singleValue()) === current
    const range = rangeValue()
    return datePart(range.start) === current || datePart(range.end) === current
  }

  const dateInRange = (date: Date) => {
    if (!isRange()) return false
    const range = rangeValue()
    const current = dateString(date)
    if (!range.start || !range.end) return false
    const startDate = datePart(range.start)
    const endDate = datePart(range.end)
    const [firstDate, lastDate] = startDate <= endDate ? [startDate, endDate] : [endDate, startDate]
    return current > firstDate && current < lastDate
  }

  function CalendarPanel() {
    const changeMonth = (amount: number) =>
      setView(new Date(view().getFullYear(), view().getMonth() + amount, 1))
    return (
      <>
        <Show when={mode() === 'datetime-range'}>
          <div class={dateHeading}>
            {rangeStep() === 'start'
              ? (props.startLabel ?? 'Start date')
              : (props.endLabel ?? 'End date')}
          </div>
        </Show>
        <div class="mb-2 flex items-center justify-between">
          <Show when={mode() === 'datetime' || mode() === 'datetime-range'}>
            <button
              type="button"
              aria-label="Previous year"
              onClick={() => changeMonth(-12)}
              class={dateNav}
            >
              «
            </button>
          </Show>
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => changeMonth(-1)}
            class={dateNav}
          >
            ‹
          </button>
          <span class="flex-1 text-center text-[13px] font-semibold">
            {monthLabel(view().getFullYear(), view().getMonth())}
          </span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => changeMonth(1)}
            class={dateNav}
          >
            ›
          </button>
          <Show when={mode() === 'datetime' || mode() === 'datetime-range'}>
            <button
              type="button"
              aria-label="Next year"
              onClick={() => changeMonth(12)}
              class={dateNav}
            >
              »
            </button>
          </Show>
        </div>
        <div class="grid grid-cols-7 justify-items-center">
          <For each={weekdays}>
            {day => <span class="pb-1 text-[11px] text-(--fui-text-subtle)">{day}</span>}
          </For>
          <For each={calendarDates()}>
            {date => {
              const currentMonth = () => date.getMonth() === view().getMonth()
              const selected = () => dateSelected(date)
              const inRange = () => dateInRange(date)
              const today = () => dateString(date) === dateString(new Date())
              return (
                <button
                  type="button"
                  aria-label={date.toLocaleDateString()}
                  aria-pressed={selected() ? 'true' : 'false'}
                  disabled={Boolean(props.disabled || dateDisabled(date))}
                  onClick={() => selectDate(date)}
                  class={`${dateButtonClass} size-8 text-[13px] ${currentMonth() ? '' : 'text-(--fui-text-disabled)'} ${inRange() ? 'rounded-none bg-(--fui-surface-muted)' : ''} ${selected() ? 'bg-(--fui-interactive) text-(--fui-surface)' : ''} ${today() && !selected() ? 'font-semibold underline' : ''} disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {date.getDate()}
                </button>
              )
            }}
          </For>
        </div>
      </>
    )
  }

  function TimePanel() {
    return (
      <>
        <Show when={mode() === 'time'}>
          <TimeFields value={singleValue} />
        </Show>
        <Show when={mode() === 'time-range'}>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <For each={['start', 'end'] as const}>
              {endpoint => {
                const endpointValue = () => rangeValue()[endpoint]
                return (
                  <div class="grid min-w-0 gap-1">
                    <span class="text-center text-xs text-(--fui-text-muted)">
                      {endpoint === 'start'
                        ? (props.startLabel ?? 'Start')
                        : (props.endLabel ?? 'End')}
                    </span>
                    <TimeFields value={endpointValue} endpoint={endpoint} />
                  </div>
                )
              }}
            </For>
          </div>
        </Show>
        <Show when={mode() === 'datetime'}>
          <div class="grid gap-2">
            <span class="text-center text-xs text-(--fui-text-muted)">Time</span>
            <TimeFields value={singleValue} />
          </div>
        </Show>
        <Show when={mode() === 'datetime-range'}>
          {(() => {
            const endpointValue = () => rangeValue()[rangeStep()]
            return (
              <div class="grid gap-2">
                <span class={timeHeading}>
                  {rangeStep() === 'start'
                    ? (props.startLabel ?? 'Start time')
                    : (props.endLabel ?? 'End time')}
                </span>
                <TimeFields value={endpointValue} endpoint={rangeStep()} />
              </div>
            )
          })()}
        </Show>
      </>
    )
  }

  function flushTimeColumns() {
    const columns = panelElement()?.querySelectorAll<HTMLElement>('[role="spinbutton"]')
    if (!columns?.length) return
    const values = Array.from(columns, column => column.getAttribute('aria-valuenow'))
    if (values.some(value => value === null)) return
    const times = Array.from({ length: Math.floor(values.length / 3) }, (_, index) =>
      values
        .slice(index * 3, index * 3 + 3)
        .map(value => pad(Number(value)))
        .join(':'),
    )
    if (mode() === 'time') stage(times[0] ?? singleValue())
    else if (mode() === 'time-range') {
      stage({ start: times[0] ?? '', end: times[1] ?? '' })
    } else if (mode() === 'datetime') {
      stage(combine(datePart(singleValue()), times[0] ?? timePart(singleValue())))
    } else if (mode() === 'datetime-range') {
      const endpoint = rangeStep()
      const range = rangeValue()
      const date = datePart(range[endpoint]) || dateString(new Date())
      stage({ ...range, [endpoint]: combine(date, times[0] ?? timePart(range[endpoint])) })
    }
  }

  function DoneButton() {
    return (
      <div class={dateFooter}>
        <Show when={mode() === 'datetime-range' && rangeStep() === 'end'}>
          <button
            type="button"
            onClick={() => {
              flushTimeColumns()
              setRangeStep('start')
              const startDate = parseDate(datePart(rangeValue().start))
              if (startDate) setView(new Date(startDate.getFullYear(), startDate.getMonth(), 1))
            }}
            class={dateBack}
          >
            Back
          </button>
        </Show>
        <button
          type="button"
          disabled={mode() === 'datetime-range' && !datePart(rangeValue()[rangeStep()])}
          onClick={() => {
            flushTimeColumns()
            if (mode() === 'datetime-range' && rangeStep() === 'start') {
              setRangeStep('end')
              const endDate = parseDate(datePart(rangeValue().end))
              if (endDate) setView(new Date(endDate.getFullYear(), endDate.getMonth(), 1))
              return
            }
            commitDraft()
          }}
          class={dateDone}
        >
          {mode() === 'datetime-range' && rangeStep() === 'start' ? 'Next' : 'Done'}
        </button>
      </div>
    )
  }

  const portalHost = createOverlay(
    open,
    () => trigger,
    () => setOpen(false),
    props,
  )
  createEffect(
    () => (open() ? panelElement() : undefined),
    floating => {
      if (!floating) return
      const update = () => {
        void computePosition(trigger, floating, {
          placement:
            mode() === 'datetime' || mode() === 'datetime-range' ? 'top-start' : 'bottom-start',
          strategy: 'fixed',
          middleware: [offset(4), flip({ padding: 8 })],
        }).then(({ x, y }) => {
          if (floating.isConnected) {
            const rect = floating.getBoundingClientRect()
            const padding = 8
            const left = Math.max(padding, Math.min(x, window.innerWidth - rect.width - padding))
            const top = Math.max(padding, Math.min(y, window.innerHeight - rect.height - padding))
            Object.assign(floating.style, {
              left: `${left}px`,
              top: `${top}px`,
              visibility: 'visible',
            })
          }
        })
      }
      floating.style.visibility = 'hidden'
      return autoUpdate(trigger, floating, update)
    },
  )

  return (
    <div class="w-full min-w-0">
      <button
        ref={element => (trigger = element)}
        id={props.id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open() ? 'true' : 'false'}
        disabled={props.disabled}
        data-fui-status={props.status}
        onClick={() => (open() ? setOpen(false) : openPicker())}
        class={dateTrigger}
      >
        <span class="min-w-0 flex-1 truncate">
          <Show
            when={!isRange()}
            fallback={
              <>
                {labelFor(committedRangeValue().start) || props.startLabel || 'Start'}
                <span class="px-2 text-(--fui-text-subtle)">–</span>
                {labelFor(committedRangeValue().end) ||
                  props.endLabel ||
                  props.emptyRangeLabel ||
                  'End'}
              </>
            }
          >
            {labelFor(committedSingleValue()) ||
              props.placeholder ||
              (mode() === 'time' ? 'Select time...' : 'Select date and time...')}
          </Show>
        </span>
        <span aria-hidden="true" class="shrink-0 text-(--fui-text-subtle)">
          <Show
            when={mode() === 'time'}
            fallback={
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                class="size-4"
              >
                <path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13H4V6a1 1 0 0 1 1-1Z" />
              </svg>
            }
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              class="size-4"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          </Show>
        </span>
      </button>

      <Show when={open() && portalHost()}>
        <Portal mount={portalHost()!}>
          <div
            ref={element => {
              setPanelElement(element)
            }}
            role="dialog"
            aria-label={
              mode() === 'time' ? 'Choose time' : isRange() ? 'Choose range' : 'Choose date'
            }
            class={`${datePanel} ${panelWidth()}`}
          >
            <Show when={hasPairedPanels()}>
              <div class="grid grid-cols-2 gap-0" style={{ 'grid-template-columns': '1fr 1fr' }}>
                <div class="min-w-0">
                  <CalendarPanel />
                </div>
                <div class={timeContainer}>
                  <div class="w-full">
                    <TimePanel />
                  </div>
                </div>
              </div>
            </Show>
            <Show when={hasDatePanel() && !hasTimePanel()}>
              <CalendarPanel />
            </Show>
            <Show when={!hasDatePanel() && hasTimePanel()}>
              <TimePanel />
            </Show>
            <DoneButton />
          </div>
        </Portal>
      </Show>
    </div>
  )
}
