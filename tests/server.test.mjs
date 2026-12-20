import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync } from 'node:fs'

test('Gruppo di 20 persone, privacy, accesso e aggiornamenti concorrenti', async (t) => {
  const dir = mkdtempSync(resolve(tmpdir(), 'passo-test-'))
  const proc = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DATA_DIR: dir },
  })
  t.after(async () => {
    if (proc.exitCode === null) {
      proc.kill()
      await once(proc, 'exit')
    }
    rmSync(dir, { recursive: true, force: true })
  })
  const [chunk] = await Promise.race([
    once(proc.stdout, 'data'),
    once(proc, 'exit').then(() => {
      throw Error('Server di test non avviato')
    }),
  ])
  const url = 'http://127.0.0.1:' + String(chunk).trim().split(' ').at(-1) + '/api/'
  async function call(path, body, cookie = '', method = body ? 'POST' : 'GET', status = 200) {
    const res = await fetch(url + path, {
      method,
      headers: { 'X-Passo': '2027', 'Content-Type': 'application/json', cookie },
      body: JSON.stringify(body),
    })
    assert.equal(res.status, status)
    return { data: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] }
  }
  const home = await fetch(new URL('/', url))
  assert.match(await home.text(), /data-mode="groups"/)
  for (const pin of ['12345', '12ab56', '1234567']) {
    await call('create', { group: 'Test', nick: 'Lia', pin }, '', 'POST', 400)
  }
  const owner = await call('create', { group: 'Prova', nick: 'Lia', pin: '015432' })
  const code = owner.data.code
  const members = await Promise.all(
    Array.from({ length: 19 }, (_, i) => call('join', { code, nick: 'Amico' + i, pin: '523469' })),
  )
  const me = async (c) => (await call('me', undefined, c)).data
  const friend = members[0].cookie
  assert.equal((await me(friend)).members.length, 20)
  await call('join', { code, nick: 'lia', pin: '666777' }, '', 'POST', 409)
  const payload = {
    title: 'Viaggio',
    kind: 'once',
    note: 'Nota privata',
    steps: [{ text: 'Dettaglio', date: '2027-04-04', done: false }],
  }
  const goal = (await call('goals', payload, owner.cookie)).data.goals[0]
  const path = 'goals/' + goal.id
  await call(path, goal, friend, 'PUT', 409)
  await call(path, goal, friend, 'DELETE', 409)
  goal.steps[0].done = true
  await call(path, goal, owner.cookie, 'PUT')
  await call(path, goal, owner.cookie, 'PUT', 409)
  const shared = await me(friend)
  assert.equal(shared.members[0].goals[0].done, 1)
  assert(!/Nota privata|Dettaglio|2027-04-04/.test(JSON.stringify(shared)))
  const other = await call('create', { group: 'Prova', nick: 'Lia', pin: '015432' })
  assert.equal(other.data.members.length, 1)
  await call('logout', {}, owner.cookie)
  assert.equal(await me(owner.cookie), null)
  await call('login', { nick: 'Lia', code, pin: '000001' }, '', 'POST', 401)
  const again = await call('login', { nick: 'lia', code, pin: '015432' })
  assert.equal(again.data.goals[0].note, 'Nota privata')
  await call(path, { rev: 2 }, again.cookie, 'DELETE')
  assert.equal((await me(friend)).members[0].goals.length, 0)
})
