import test from 'node:test'
import assert from 'node:assert/strict'
import { generate, infer, due, revised } from '../src/coach.mjs'
const year = (title) => ({ ...infer(title), start: '2027-01-01', end: '2027-12-31' })
test('Sport, giorni e orari reali', () => {
  const q = { ...year('Fare più sport'), action: 'Correre', slot: 'Mattina' }
  const g = generate(q)
  assert.equal(g.steps.length, 52)
  assert.equal(g.steps[0].date, '2027-01-02')
  assert.equal(g.steps.at(-1).date, '2027-12-25')
  assert.equal(g.steps[0].text, 'Correre per 15 min · Mattina')
  assert.throws(() => generate({ ...q, end: q.start }))
  assert.equal(generate({ ...q, days: [0, 1, 2, 3, 4, 5, 6] }).steps.length, 365)
})
test('Importi mensili e libri', () => {
  const g = generate(year('Nel 2027 risparmiare 1.200 €'))
  assert.equal(g.steps.length, 12)
  assert.equal(g.steps[1].date, '2027-02-28')
  assert.equal(g.steps[1].text, 'Mettere da parte 100 €')
  assert.equal(generate(year('Leggere di più')).steps[0].text, 'Leggere 1 libro')
})
test('Viaggio e preparativi anche con una sola giornata', () => {
  const q = year('Visitare Lisbona')
  const g = generate(q)
  assert.equal(g.steps.length, 6)
  assert.equal(g.steps.at(-1).date, q.end)
  assert.equal(generate({ ...q, start: q.end }).steps.length, 1)
})
test('La revisione conserva lo storico e i passi futuri completati', () => {
  const g = generate(year('Correre'))
  g.steps[6].done = true
  assert.equal(due(g, '2027-01-28'), false)
  const d = '2027-01-29'
  assert.equal(due(g, d), true)
  const next = revised(g, d, -1)
  assert.equal(due(next, d), false)
  assert.deepEqual(next.steps[6], g.steps[6])
  assert.deepEqual(next.steps[1], g.steps[1])
  assert.match(next.steps[4].text, /12 min/)
  assert.equal(due(next, '2027-02-26'), true)
})
