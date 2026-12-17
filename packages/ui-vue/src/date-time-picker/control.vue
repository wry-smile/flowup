<script setup lang="ts">
import type { DateTimePickerProps } from './types'
import { computed, ref } from 'vue'
import { useLayer } from '../shared/layer'
import * as styles from '../browser/date-styles'
import {
  asRange,
  datePart,
  dateString,
  combine,
  timePart,
  parseDate,
  monthLabel,
  pad,
  type DateTimeValue,
} from '../core/date'
import { useField } from '../shared/value'
const props = defineProps<DateTimePickerProps>()
const emit = defineEmits<{ 'update:value': [next: DateTimeValue | null] }>()
const { current, change } = useField<DateTimeValue | null>(
  'value',
  () => props.value,
  props.defaultValue,
  null,
  next => {
    emit('update:value', next)
    props.onChange?.(next)
  },
)

const open = ref(false)
const mode = computed(() => props.mode ?? 'datetime')
const range = computed(() => mode.value.endsWith('-range'))
const calendar = computed(() => !mode.value.startsWith('time'))
const clock = computed(() => mode.value.startsWith('time') || mode.value.startsWith('datetime'))
const { anchor, host, panel } = useLayer(
  () => open.value && !props.disabled,
  () => (open.value = false),
  {
    get mountTo() {
      return props.mountTo
    },
    get popupMinWidth() {
      return calendar.value && clock.value ? 592 : 296
    },
  },
)
const view = ref(new Date())
const draft = ref({ start: '', end: '' })
const endpoint = ref<'start' | 'end'>('start')
const active = computed(() => draft.value[endpoint.value])
const display = computed(() =>
  typeof current.value === 'string'
    ? current.value
    : current.value?.start
      ? [current.value.start, current.value.end].join(' ~ ')
      : '',
)
function show() {
  draft.value =
    typeof current.value === 'string'
      ? { start: current.value, end: '' }
      : { ...asRange(current.value) }
  endpoint.value = 'start'
  view.value = parseDate(datePart(draft.value.start)) ?? new Date()
  open.value = !open.value
}
function move(delta: number) {
  view.value = new Date(view.value.getFullYear(), view.value.getMonth() + delta, 1)
}
const days = computed(() => {
  const y = view.value.getFullYear(),
    m = view.value.getMonth()
  const offset = (new Date(y, m, 1).getDay() + 6) % 7
  return Array.from({ length: 42 }, (_, i) => new Date(y, m, 1 + i - offset))
})
function select(day: string) {
  if (mode.value === 'date-range') {
    const { start, end } = draft.value
    draft.value =
      !start || end
        ? { start: day, end: '' }
        : day < start
          ? { start: day, end: start }
          : { start, end: day }
  } else draft.value[endpoint.value] = clock.value ? combine(day, timePart(active.value)) : day
}
function setTime(index: number, part: number) {
  const parts = timePart(active.value).split(':')
  parts[index] = pad(part)
  const time = parts.join(':')
  draft.value[endpoint.value] = calendar.value
    ? combine(datePart(active.value) || dateString(new Date()), time)
    : time
}
function invalid(value: string) {
  return (
    !value ||
    !!(
      (props.min && value < props.min) ||
      (props.max &&
        value > props.max &&
        !(props.max.length === 10 && datePart(value) === props.max))
    )
  )
}
const stagedRange = computed(() => range.value && clock.value)
function done() {
  if (stagedRange.value && endpoint.value === 'start') {
    endpoint.value = 'end'
    return
  }
  change(range.value ? { ...draft.value } : draft.value.start)
  open.value = false
}
</script>
<template>
  <button
    ref="anchor"
    type="button"
    :id="id"
    :disabled="disabled"
    :data-fui-status="status"
    :class="styles.dateTrigger"
    :aria-expanded="open"
    @click="show"
  >
    <span class="truncate">{{
      display || placeholder || (range ? (emptyRangeLabel ?? 'Select range') : 'Select ' + mode)
    }}</span
    ><span aria-hidden="true">▾</span>
  </button>
  <Teleport v-if="host" :to="host"
    ><div ref="panel" role="dialog" :class="styles.datePanel">
      <div v-if="range" :class="styles.dateHeading">
        {{ startLabel ?? 'Start' }} · {{ draft.start || '—' }} / {{ endLabel ?? 'End' }} ·
        {{ draft.end || '—' }}
      </div>
      <div class="flex flex-wrap gap-3">
        <div v-if="calendar" class="min-w-[232px] flex-1">
          <div class="flex items-center justify-between">
            <button
              type="button"
              :class="styles.dateNav"
              aria-label="Previous month"
              @click="move(-1)"
            >
              ‹</button
            >{{ monthLabel(view.getFullYear(), view.getMonth())
            }}<button
              type="button"
              :class="styles.dateNav"
              aria-label="Next month"
              @click="move(1)"
            >
              ›
            </button>
          </div>
          <div class="grid grid-cols-7 text-center text-[12px]">
            <span v-for="day in '一二三四五六日'" :key="day" class="py-2">{{ day }}</span>
            <button
              v-for="day in days"
              :key="dateString(day)"
              type="button"
              :aria-label="dateString(day)"
              class="h-8 rounded hover:bg-(--fui-surface-hover) disabled:opacity-30"
              :class="[
                day.getMonth() !== view.getMonth() && 'text-(--fui-text-subtle)',
                [datePart(draft.start), datePart(draft.end)].includes(dateString(day))
                  ? 'bg-(--fui-accent) text-white'
                  : draft.start && dateString(day) > draft.start && dateString(day) < draft.end
                    ? 'bg-(--fui-surface-muted)'
                    : '',
              ]"
              :disabled="
                !!(
                  (min && dateString(day) < datePart(min)) ||
                  (max && dateString(day) > datePart(max))
                )
              "
              @click="select(dateString(day))"
            >
              {{ day.getDate() }}
            </button>
          </div>
        </div>
        <div v-if="clock" class="flex min-w-[180px] flex-1 gap-1">
          <div v-for="(count, i) in [24, 60, 60]" :key="i" class="flex-1">
            <div :class="styles.timeHeading">{{ ['HH', 'mm', 'ss'][i] }}</div>
            <div class="fui-scrollbar h-52 overflow-auto">
              <button
                v-for="n in count"
                :key="n"
                type="button"
                class="block h-7 w-full rounded text-[13px] hover:bg-(--fui-surface-hover)"
                :class="
                  timePart(active).split(':')[i] === pad(n - 1) &&
                  'bg-(--fui-surface-selected) font-semibold'
                "
                :disabled="i === 2 && !!step && (n - 1) % step !== 0"
                @click="setTime(i, n - 1)"
              >
                {{ pad(n - 1) }}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div :class="styles.dateFooter">
        <button
          v-if="endpoint === 'end'"
          type="button"
          :class="styles.dateBack"
          @click="endpoint = 'start'"
        >
          Back
        </button>
        <button
          type="button"
          :class="styles.dateDone"
          @click="
            change(null);
            open = false
          "
        >
          Clear
        </button>
        <button
          type="button"
          :class="styles.dateDone"
          :disabled="
            invalid(draft.start) ||
            (range &&
              (!stagedRange || endpoint === 'end') &&
              (invalid(draft.end) || draft.end < draft.start))
          "
          @click="done"
        >
          {{ stagedRange && endpoint === 'start' ? 'Next' : 'Done' }}
        </button>
      </div>
    </div></Teleport
  >
</template>
