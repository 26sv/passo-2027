import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { readFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, extname, dirname } from 'node:path'
import { validDate } from './src/plan.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const personal = process.argv.includes('--personal')
const dir = resolve(process.env.DATA_DIR || root + '/data')
if (!personal) mkdirSync(dir, { recursive: true, mode: 0o700 })
const db = new DatabaseSync(personal ? ':memory:' : dir + '/passo.sqlite')
db.exec(`
PRAGMA foreign_keys=ON;
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS groups(code TEXT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, code TEXT REFERENCES groups(code), nick TEXT, norm TEXT, salt TEXT, hash BLOB, UNIQUE(code,norm));
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INTEGER REFERENCES users(id), expires INTEGER);
CREATE TABLE IF NOT EXISTS goals(id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER REFERENCES users(id), rev INTEGER DEFAULT 1, data TEXT);
CREATE INDEX IF NOT EXISTS owner ON goals(uid);
`)
const get = (sql, ...p) => db.prepare(sql).get(...p),
  all = (sql, ...p) => db.prepare(sql).all(...p),
  run = (sql, ...p) => db.prepare(sql).run(...p)
const digest = (s) => createHash('sha256').update(s).digest('hex')
const derive = promisify(scrypt)
function requireThat(ok, msg = 'Controlla i dati inseriti.', status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status })
}
function str(s, max, min = 1) {
  requireThat(
    typeof s === 'string' && s.trim().length >= min && s.length <= max && !s.includes('\0'),
  )
  return s.trim()
}
function cleanGoal(g) {
  requireThat(g && ['once', 'habit', 'total'].includes(g.kind))
  const title = str(g.title, 90),
    note = str(g.note, 3000, 0)
  requireThat(
    Array.isArray(g.steps) && g.steps.length > 0 && g.steps.length <= 366,
    'Servono da 1 a 366 passi.',
  )
  const steps = g.steps
    .map((s) => {
      requireThat(
        validDate(s?.date) && typeof s.done === 'boolean',
        'Controlla date e passi del piano.',
      )
      return { date: s.date, text: str(s.text, 180), done: s.done }
    })
    .sort((a, b) => a.date.localeCompare(b.date))
  return {
    kind: g.kind,
    title,
    note,
    steps,
    ...(validDate(g.reviewFrom) ? { reviewFrom: g.reviewFrom } : {}),
  }
}
function state(u) {
  const group = get('SELECT name FROM groups WHERE code=?', u.code).name
  const goals = [],
    members = all('SELECT id,nick FROM users WHERE code=? ORDER BY id', u.code).map((m) => {
      const summary = all('SELECT * FROM goals WHERE uid=? ORDER BY id DESC', m.id).map((row) => {
        const g = JSON.parse(row.data)
        if (m.id === u.id) goals.push({ ...g, id: row.id, rev: row.rev })
        return { title: g.title, done: g.steps.filter((s) => s.done).length, total: g.steps.length }
      })
      return { nick: m.nick, me: m.id === u.id, goals: summary }
    })
  return { group, code: u.code, nick: u.nick, members, goals }
}
const buckets = new Map()
function limit(key, max, ms = 900000) {
  const now = Date.now()
  if (!buckets.has(key) || buckets.get(key).end <= now)
    buckets.set(key, { count: 0, end: now + ms })
  requireThat(++buckets.get(key).count <= max, 'Troppi tentativi. Riprova tra qualche minuto.', 429)
}
setInterval(() => {
  for (const [k, v] of buckets) if (v.end <= Date.now()) buckets.delete(k)
}, 60000).unref()
const cookie = (token, age) =>
  'passo=' +
  token +
  '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
  age +
  (process.env.NODE_ENV === 'production' ? '; Secure' : '')
async function api(req, res, path) {
  const method = req.method
  let body = {}
  if (method !== 'GET') {
    requireThat(
      req.headers['x-passo'] === '2027' && req.headers['content-type'] === 'application/json',
      'Richiesta non valida.',
      403,
    )
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      requireThat(raw.length < 150000)
    }
    try {
      body = JSON.parse(raw)
    } catch {
      requireThat(false)
    }
    requireThat(body && typeof body === 'object')
  }
  const token = digest(req.headers.cookie?.match(/(?:^|; *)passo=([a-f0-9]{64})\b/)?.[1] || '')
  if (method === 'POST' && path === '/api/logout') {
    run('DELETE FROM sessions WHERE token=?', token)
    res.setHeader('Set-Cookie', cookie('', 0))
    return {}
  }
  if (method === 'POST' && ['/api/create', '/api/join', '/api/login'].includes(path)) {
    const create = path === '/api/create'
    limit(req.socket.remoteAddress, 180)
    const nick = str(body.nick, 24),
      norm = nick.normalize('NFKC').toLowerCase()
    requireThat(
      typeof body.pin === 'string' && /^\d{6}$/.test(body.pin),
      'Il PIN deve avere 6 cifre.',
    )
    const code = create
      ? randomBytes(5).toString('hex').toUpperCase()
      : str(body.code, 16).toUpperCase()
    const name = create ? str(body.group, 40) : null
    if (!create)
      requireThat(
        get('SELECT 1 FROM groups WHERE code=?', code),
        'Codice di invito non valido.',
        404,
      )
    let uid
    if (path === '/api/login') {
      limit('user:' + code + norm, 12)
      const user = get('SELECT * FROM users WHERE code=? AND norm=?', code, norm)
      const key = await derive(body.pin, user?.salt || randomBytes(16), 64, {
        N: 32768,
        maxmem: 67108864,
      })
      requireThat(user && timingSafeEqual(user.hash, key), 'Nickname o PIN errato.', 401)
      buckets.delete('user:' + code + norm)
      uid = user.id
    } else {
      const salt = randomBytes(16).toString('hex')
      const key = await derive(body.pin, salt, 64, { N: 32768, maxmem: 67108864 })
      requireThat(
        !get('SELECT id FROM users WHERE code=? AND norm=?', code, norm),
        'Nickname già in uso. Scegline un altro o accedi.',
        409,
      )
      db.exec('BEGIN')
      try {
        if (create) run('INSERT INTO groups VALUES(?,?)', code, name)
        uid = run(
          'INSERT INTO users(code,nick,norm,salt,hash) VALUES(?,?,?,?,?)',
          code,
          nick,
          norm,
          salt,
          key,
        ).lastInsertRowid
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    }
    const session = randomBytes(32).toString('hex'),
      ttl = 60 * 60 * 24 * 60
    run('DELETE FROM sessions WHERE expires<=? OR token=?', Date.now(), token)
    run('INSERT INTO sessions VALUES(?,?,?)', digest(session), uid, Date.now() + ttl * 1000)
    res.setHeader('Set-Cookie', cookie(session, ttl))
    return state({ id: uid, nick: get('SELECT nick FROM users WHERE id=?', uid).nick, code })
  }
  const u = get(
    'SELECT u.id,code,nick FROM users u JOIN sessions s ON u.id=s.uid WHERE s.token=? AND s.expires>?',
    token,
    Date.now(),
  )
  if (method === 'GET' && path === '/api/me') return u ? state(u) : null
  requireThat(u, 'Sessione scaduta. Accedi di nuovo.', 401)
  if (path === '/api/goals' && method === 'POST') {
    const data = JSON.stringify(cleanGoal(body))
    requireThat(
      get('SELECT count(*) n FROM goals WHERE uid=?', u.id).n < 100,
      'Hai raggiunto il limite di 100 obiettivi.',
    )
    run('INSERT INTO goals(uid,data) VALUES(?,?)', u.id, data)
  } else if (/^\/api\/goals\/\d+$/.test(path) && ['PUT', 'DELETE'].includes(method)) {
    requireThat(Number.isInteger(body.rev))
    const keys = [Number(path.split('/').pop()), u.id, body.rev]
    const result =
      method === 'DELETE'
        ? run('DELETE FROM goals WHERE id=? AND uid=? AND rev=?', ...keys)
        : run(
            'UPDATE goals SET data=?,rev=rev+1 WHERE id=? AND uid=? AND rev=?',
            JSON.stringify(cleanGoal(body)),
            ...keys,
          )
    requireThat(
      result.changes === 1,
      'Il piano è cambiato su un altro dispositivo. Ricarica la pagina.',
      409,
    )
  } else requireThat(false, 'Pagina non trovata.', 404)
  return state(u)
}
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain',
}
createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
  )
  res.setHeader('Cache-Control', 'no-store')
  try {
    const path = req.url.split('?')[0]
    if (path.startsWith('/api/')) {
      requireThat(!personal, 'Modalità personale.', 404)
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(await api(req, res, path)))
    } else {
      const file = path === '/' ? '/index.html' : path,
        type = types[extname(file)]
      requireThat(/^\/[a-zA-Z0-9._-]+$/.test(file) && type, 'File non trovato.', 404)
      let data
      try {
        data = readFileSync(root + '/dist' + file)
      } catch {
        requireThat(false, 'File non trovato.', 404)
      }
      // A static copy always uses the personal planner. Only this server provides group APIs.
      if (file === '/index.html' && !personal)
        data = data
          .toString('utf8')
          .replace('<html lang="it">', '<html lang="it" data-mode="groups">')
      res.setHeader('Content-Type', type)
      if (type.startsWith('image/') || type.startsWith('font/'))
        res.setHeader('Cache-Control', 'public,max-age=86400')
      res.end(data)
    }
  } catch (e) {
    if (!e.status) console.error(e.message)
    res.statusCode = e.status || 500
    res.end(JSON.stringify({ error: e.status ? e.message : 'Errore del server. Riprova.' }))
  }
}).listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', function () {
  const port = this.address().port
  console.log('Vamos 2027 pronto sulla porta ' + port)
  if (personal) {
    const url = 'http://127.0.0.1:' + port
    console.log(url)
    if (process.argv.includes('--open') && process.platform === 'darwin') execFile('open', [url])
  }
})
