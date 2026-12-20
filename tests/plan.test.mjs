import test from 'node:test'
import assert from 'node:assert/strict'
import { plan, validDate, calendarFile, byMonth } from '../src/plan.mjs'
const cfg = {
  title: 'Leggere',
  action: 'Leggere',
  kind: 'total',
  start: '2027-01-01',
  end: '2027-12-31',
  high: 12,
  unit: 'libri',
}
test('12 libri in 12 mesi', () => {
  const s = plan(cfg)
  assert.equal(Object.keys(byMonth(s)).length, 12)
  assert.equal(s[1].date, '2027-02-28')
  assert.equal(s[0].text, 'Leggere 1 libro')
})
test('Importi distribuiti senza perdere unità', () => {
  for (const high of [1, 11, 52, 53, 829]) {
    const steps = plan({ ...cfg, high, action: '', start: '2027-03-22', end: '2027-06-07' })
    assert.equal(
      steps.reduce((n, s) => n + parseInt(s.text), 0),
      high,
    )
    assert.equal(steps.at(-1).date, '2027-06-07')
  }
})
test('Abitudine breve, costante o progressiva', () => {
  const habit = { ...cfg, kind: 'habit', low: 4, high: 10, end: '2027-01-28' }
  assert.deepEqual(
    plan(habit).map((s) => s.text),
    [4, 6, 8, 10].map((n) => 'Leggere ' + n + ' libri'),
  )
  assert(plan({ ...habit, low: 10 }).every((s) => s.text === 'Leggere 10 libri'))
  assert.equal(plan({ ...habit, end: habit.start }).length, 1)
  assert.throws(() => plan({ ...habit, low: 11 }))
})
test('Date reali solo nel 2027', () => {
  assert(!validDate('2027-02-29'))
  assert(!validDate('2028-01-01'))
  assert.throws(() => plan({ ...cfg, end: '2026-12-31' }))
  assert.throws(() => plan({ ...cfg, start: '2027-02-28', end: '2027-02-01' }))
})
test('Visita singola e formato calendario', () => {
  const title = 'Città, monti; ' + 'è'.repeat(60)
  const steps = plan({ ...cfg, kind: 'once', title })
  assert.deepEqual(steps, [{ date: cfg.end, text: title, done: false }])
  const cal = calendarFile({ id: 1, rev: 1, steps, title, note: 'segreto' }, 'localhost')
  assert(cal.includes('DTEND;VALUE=DATE:20280101'))
  assert(!cal.includes('segreto'))
  assert(cal.split('\r\n').every((line) => Buffer.byteLength(line) <= 75))
})
