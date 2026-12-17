import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveValue } from '../src/control'
import { filterOptions, toggleValue } from '../src/option'
import { matchRows } from '../src/list'
import { convertValue, formatJson } from '../src/typed-input'
import { collectExpanded, findPathByValue, treeHasMatch } from '../src/tree'
import { normalizeNumber } from '../src/number'
import { combine, asRange, dateString, parseDate, timePart } from '../src/date'

test('explicit undefined resets controlled values without discarding falsy values', () => {
  assert.equal(resolveValue(true, undefined, 42, null), null)
  assert.equal(resolveValue(false, 1, 0, null), 0)
  assert.equal(resolveValue(true, false, true, false), false)
  assert.equal(resolveValue(true, '', 'old', 'fallback'), '')
})
test('filtering preserves metadata and toggling never mutates prior selections', () => {
  const item = { value: false, label: 'Disabled', id: 12 }
  const values = Object.freeze([0, false, '0'])
  assert.equal(filterOptions([item], ' ABLE ')[0], item)
  assert.deepEqual(toggleValue(values, 0), [false, '0'])
  assert.deepEqual(toggleValue(values, true), [0, false, '0', true])
})
test('row identity follows keys and each row is used only once', () => {
  assert.deepEqual(
    matchRows([1, 2], [2, 2, 1, 3], id => id),
    [1, -1, 0, -1],
  )
  assert.deepEqual(matchRows([1], [2, 3]), [0, -1])
})
test('typed input preserves invalid JSON drafts and converts serialized values', () => {
  assert.equal(convertValue('false', 'bool'), false)
  assert.equal(convertValue('0', 'num'), 0)
  assert.equal(convertValue(' ', 'num'), null)
  assert.equal(convertValue('abc', 'num'), null)
  assert.equal(convertValue(false, 'str'), 'false')
  assert.equal(formatJson('{"x":'), '{"x":')
})
test('number normalization handles precision and invalid browser input', () => {
  assert.equal(normalizeNumber(10.126, 2), 10.13)
  assert.equal(normalizeNumber(0), 0)
  assert.equal(normalizeNumber(Number.NaN), null)
  assert.equal(normalizeNumber(Infinity), null)
})
test('tree lookup distinguishes boolean and numeric keys', () => {
  const root = {
    label: 'Root',
    value: 1,
    children: [
      { label: 'False', value: false },
      { label: 'Zero', value: 0 },
    ],
  }
  assert.equal(findPathByValue([root], false), 'Root / False')
  assert.equal(findPathByValue([root], 0), 'Root / Zero')
  assert.equal(treeHasMatch(root, '', 'zero'), true)
  assert.deepEqual(collectExpanded([root], 'Root / False'), ['Root'])
})
test('local date values round trip without a timezone conversion', () => {
  const day = '2024-02-29'
  assert.equal(dateString(parseDate(day)!), day)
  assert.equal(combine(day, timePart(day + 'T09:20')), day + ' 09:20:00')
  assert.deepEqual(asRange(null), { start: '', end: '' })
})
