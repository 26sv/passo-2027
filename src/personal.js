// GitHub Pages has no API. Keep the key in memory and persist only the sealed plan.
const encoder = new TextEncoder()
const decoder = new TextDecoder()
const random = (n) => crypto.getRandomValues(new Uint8Array(n))
const changed = 'Il piano è cambiato in un’altra scheda. Ricarica e accedi di nuovo.'
let session
let database

async function derive(password, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function open() {
  if (!database) {
    database = await new Promise((resolve, reject) => {
      const request = indexedDB.open('vamos-2027:' + new URL('.', location.href).pathname, 1)
      request.onupgradeneeded = () => request.result.createObjectStore('plans')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () =>
        reject(Error('Consenti il salvataggio dei dati del sito per usare il piano.'))
    })
  }
  return database
}

async function load(id) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = db.transaction('plans').objectStore('plans').get(id)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(Error('Non riesco a leggere il piano in questo browser.'))
  })
}

async function save(current, data) {
  const { id, key, revision, salt } = current
  const iv = random(12)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(id) },
    key,
    encoder.encode(JSON.stringify(data)),
  )
  const db = await open()
  await new Promise((resolve, reject) => {
    const tx = db.transaction('plans', 'readwrite')
    const store = tx.objectStore('plans')
    const req = store.get(id)
    tx.oncomplete = resolve
    tx.onabort = () => reject(Error('Salvataggio non riuscito. Controlla lo spazio nel browser.'))
    req.onsuccess = () => {
      if ((req.result?.revision ?? 0) !== revision) {
        reject(Error(changed))
        tx.abort()
        return
      }
      store.put({ revision: revision + 1, salt, iv, ciphertext }, id)
    }
  })
  session = { ...current, revision: revision + 1, data }
  return data
}

export async function personal(path, body, method) {
  if (path === 'me') return session?.data ?? null
  if (path === 'logout') {
    session = undefined
    return null
  }
  if (path === 'create' || path === 'login') {
    if (!globalThis.crypto?.subtle || !globalThis.indexedDB)
      throw Error('Apri il planner in HTTPS o su localhost e abilita i dati del sito.')
    const nick = body.nick.trim()
    const id = nick.normalize('NFKC').toLowerCase()
    const record = await load(id)
    if (path === 'create') {
      if (record) throw Error('Questo nickname ha già un piano nel browser. Seleziona Accedi.')
      const salt = random(16)
      const key = await derive(body.password, salt)
      return save({ id, key, salt, revision: 0 }, { nick, goals: [], nextId: 1 })
    }
    if (!record)
      throw Error(
        'Nessun piano con questo nickname in questo browser. Controlla il nickname o crea un piano.',
      )
    const { salt, iv, ciphertext, revision } = record
    const key = await derive(body.password, salt)
    let plain
    try {
      plain = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv, additionalData: encoder.encode(id) },
        key,
        ciphertext,
      )
    } catch {
      throw Error('Password errata o piano danneggiato. Controlla la password e riprova.')
    }
    const data = JSON.parse(decoder.decode(plain))
    session = { id, key, salt, revision, data }
    return data
  }
  if (!session) throw Error('Accedi di nuovo.')
  const { data } = session
  const goal = structuredClone(body)
  goal.steps?.sort((a, b) => a.date.localeCompare(b.date))
  if (path === 'goals' && method === 'POST') {
    const id = data.nextId
    return save(session, {
      ...data,
      nextId: id + 1,
      goals: [{ ...goal, id, rev: 1 }, ...data.goals],
    })
  }
  const id = Number(path.split('/')[1])
  if (!data.goals.some((g) => g.id === id && g.rev === goal.rev)) throw Error(changed)
  const goals = data.goals.flatMap((g) =>
    g.id !== id ? [g] : method === 'DELETE' ? [] : [{ ...goal, id, rev: goal.rev + 1 }],
  )
  return save(session, { ...data, goals })
}
