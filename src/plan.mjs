export const first = '2027-01-01',
  last = '2027-12-31'
export function validDate(d) {
  return (
    typeof d === 'string' &&
    /^2027-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d
  )
}
export function plus(d, n) {
  const dt = new Date(d)
  dt.setUTCDate(dt.getUTCDate() + n)
  return dt.toISOString().slice(0, 10)
}
export const today = () => new Date().toLocaleDateString('sv-SE')
export function startDate() {
  const d = today()
  return validDate(d) ? d : first
}
export const fmt = (d, options = { day: 'numeric', month: 'short' }) =>
  new Date(d).toLocaleDateString('it-IT', { timeZone: 'UTC', ...options })
export const monthName = (d) => fmt(d, { month: 'long' }).replace(/^./, (s) => s.toUpperCase())
export function byMonth(steps) {
  const out = {}
  steps.forEach((s, i) => (out[s.date.slice(0, 7)] ??= []).push({ ...s, i }))
  return out
}
export const count = (steps) => steps.filter((s) => s.done).length
export const percent = (n, total) => (total ? Math.round((n * 100) / total) : 0)

// Spread check-ins evenly so a partial week does not compress the first step.
// For small totals, use fewer check-ins, always including the deadline.
export function plan({ kind, title, start, end, unit, low, high, action, monthlyTarget = false }) {
  if (!validDate(end)) throw Error('Scegli una data nel 2027.')
  if (kind === 'once') return [{ date: end, text: title.trim(), done: false }]
  if (!validDate(start) || start > end)
    throw Error('La data di inizio deve precedere o coincidere con la scadenza.')
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1
  const weeks = Math.max(1, Math.round(days / 7))
  const habit = kind === 'habit',
    target = Number(high),
    base = Number(low)
  if (!Number.isInteger(target) || target < 1 || target > 1000000 || !unit.trim())
    throw Error('Indica una quantità intera positiva e la sua unità di misura.')
  if (habit && (!Number.isInteger(base) || base < 1 || base > target))
    throw Error('Scegli un valore iniziale tra 1 e il traguardo settimanale.')
  const startMonth = Number(start.slice(5, 7)),
    months = Number(end.slice(5, 7)) - startMonth + 1
  const n = habit ? weeks : Math.min(monthlyTarget ? months : weeks, target)
  const monthly = !habit && n === months && start.endsWith('-01') && plus(end, 1).endsWith('-01')
  const singular = {
    libri: 'libro',
    pagine: 'pagina',
    minuti: 'minuto',
    giorni: 'giorno',
    volte: 'volta',
    ore: 'ora',
    lezioni: 'lezione',
    sessioni: 'sessione',
  }
  return Array.from({ length: n }, (_, i) => {
    const date = monthly
      ? new Date(Date.UTC(2027, startMonth + i, 0)).toISOString().slice(0, 10)
      : plus(start, Math.ceil((days * (i + 1)) / n) - 1)
    const amount = habit
      ? n === 1
        ? target
        : Math.round(base + ((target - base) * i) / (n - 1))
      : Math.floor((target * (i + 1)) / n) - Math.floor((target * i) / n)
    const label =
      amount === 1 && Object.hasOwn(singular, unit.trim()) ? singular[unit.trim()] : unit.trim()
    const text = [action.trim(), amount, label].filter(Boolean).join(' ')
    return { date, text, done: false }
  })
}

const escapeICS = (s) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&')
function fold(line) {
  let bytes = 0,
    out = ''
  for (const char of line) {
    const n = new TextEncoder().encode(char).length
    if (bytes + n > 74) {
      out += '\r\n '
      bytes = 1
    }
    out += char
    bytes += n
  }
  return out
}
export function calendarFile(g, host) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vamos 2027//Planner//IT',
    ...g.steps.flatMap((s, i) => [
      'BEGIN:VEVENT',
      'UID:passo-' + g.id + '-' + i + '@' + host,
      'DTSTAMP:' + stamp,
      'SEQUENCE:' + g.rev,
      'DTSTART;VALUE=DATE:' + s.date.replaceAll('-', ''),
      'DTEND;VALUE=DATE:' + plus(s.date, 1).replaceAll('-', ''),
      'SUMMARY:' + escapeICS(s.text === g.title ? g.title : g.title + ' · ' + s.text),
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}
