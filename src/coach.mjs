import { plan, plus, validDate, last, startDate } from './plan.mjs'
export const areas = {
  'Salute e forma fisica': ['Fare più sport', 'Dormire meglio', 'Camminare di più'],
  'Benessere mentale': ['Rilassarmi', 'Scrivere un diario'],
  'Cultura e apprendimento': ['Leggere di più', 'Imparare una lingua'],
  'Lavoro e carriera': ['Aggiornare il CV', 'Sviluppare una competenza'],
  'Finanze personali': ['Risparmiare', 'Controllare le spese'],
  'Relazioni e amicizie': ['Vedere gli amici', 'Sentire la famiglia'],
  'Viaggi ed esperienze': ['Organizzare un viaggio', 'Visitare un museo'],
  'Hobby e creatività': ['Imparare a disegnare', 'Suonare uno strumento'],
  'Abitudini e disciplina': ['Essere più ordinato', 'Usare meno il telefono'],
  Altro: [],
}
export const obstacles = {
  'Poco tempo':
    'Tieni libero un piccolo spazio in agenda. Se salta, scegli subito un altro momento.',
  'Poca motivazione': 'Chiedi a un amico di fare il primo passo con te.',
  Stanchezza: 'Sposta il prossimo passo nel momento in cui hai più energia.',
  Dimenticanze: 'Abbina il passo a un gesto quotidiano e aggiungi un promemoria al calendario.',
  Organizzazione: 'Prepara la sera prima tutto quello che ti serve.',
  'Obiettivi troppo ambiziosi': 'Riduci a metà il prossimo impegno e riparti da lì.',
  'Nessuno per ora': 'Rivedi il piano dopo le prime quattro settimane.',
}
export const days = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica']
export function infer(title) {
  const s = title.toLowerCase(),
    n = Number(
      s
        .replace(/\b2027\b/g, '')
        .replace(/(\d)\.(?=\d{3}\b)/g, '$1')
        .match(/\d+/)?.[0],
    )
  const defaults = {
    title,
    kind: 'habit',
    action: title,
    unit: 'volte',
    total: 12,
    base: 0,
    days: [5],
    minutes: 15,
    slot: 'Orario libero',
    start: startDate(),
    end: last,
    obstacle: 'Nessuno per ora',
    budget: '',
    sport: false,
    trip: false,
  }
  if (/rispar|accanton|mettere da parte|€/.test(s))
    return { ...defaults, kind: 'total', unit: '€', action: 'Mettere da parte', total: n || 1200 }
  if (/leggere|libri/.test(s))
    return { ...defaults, kind: 'total', unit: 'libri', action: 'Leggere', total: n || 12 }
  const trip = /viaggi|visitare|partire|lisbona/.test(s)
  if (trip || /evento| cv|matrimoni|trasloc|iscriver|organizzare|esame|consegna/.test(s))
    return { ...defaults, kind: 'once', trip, end: '' }
  const suggestions = [
    [/sport|allenar|attività fisica/, 'Camminare'],
    [/correre|corsa/, 'Correre'],
    [/dormire/, 'Leggere prima di dormire'],
    [/cammin/, 'Camminare'],
    [/rilass/, 'Meditare'],
    [/lingua|inglese|spagnolo/, 'Fare esercizi di lingua'],
    [/competenza/, 'Seguire una lezione'],
    [/ordinato/, 'Riordinare una stanza'],
    [/telefono/, 'Tenere il telefono spento'],
    [/disegn/, 'Disegnare'],
    [/famiglia/, 'Chiamare la famiglia'],
  ]
  return {
    ...defaults,
    sport: suggestions[0][0].test(s),
    action: suggestions.find(([re]) => re.test(s))?.[1] || title,
  }
}
export function generate(q) {
  const { kind, start, end, slot, days: chosen, minutes } = q
  if (!validDate(start) || !validDate(end) || start > end)
    throw Error('Controlla le date del 2027.')
  let steps,
    title = q.title.trim(),
    note = obstacles[q.obstacle]
  if (kind === 'habit') {
    if (!chosen.length || !q.action.trim() || !(minutes > 0))
      throw Error('Indica azione, durata e almeno un giorno.')
    const action = q.action.trim() + ' per ' + minutes + ' min'
    title =
      action + ' · ' + chosen.length + (chosen.length === 1 ? ' volta' : ' volte') + ' a settimana'
    steps = []
    for (let d = start; d <= end; d = plus(d, 1))
      if (chosen.includes((new Date(d).getUTCDay() + 6) % 7))
        steps.push({ date: d, text: action + ' · ' + slot, done: false })
    if (!steps.length)
      throw Error('Nessuno dei giorni scelti cade nel periodo. Cambia giorno o date.')
    note +=
      ' Se hai poco tempo, prova solo ' +
      Math.max(1, Math.floor(minutes / 3)) +
      ' min. ' +
      (q.action === 'Correre' ? 'Puoi anche fare una breve passeggiata.' : '')
  } else if (kind === 'total') {
    steps = plan({ ...q, high: q.total, monthlyTarget: q.unit.trim() === '€' })
    title = [q.action.trim(), q.total, q.unit.trim()].join(' ')
  } else {
    const span = (Date.parse(end) - Date.parse(start)) / 86400000
    const prep = q.trip
      ? [
          'Definire il budget' + (q.budget ? ' di ' + q.budget + ' €' : ''),
          'Scegliere date e itinerario',
          'Verificare e prenotare i trasporti',
          'Organizzare il soggiorno',
          'Controllare documenti e prenotazioni',
        ]
      : [
          'Definire il risultato desiderato',
          'Preparare il materiale necessario',
          'Completare una prima prova',
          'Verificare gli ultimi dettagli',
        ]
    const items = [...prep.slice(0, span), title]
    steps = items.map((text, i) => ({
      text,
      date: items.length === 1 ? end : plus(start, Math.floor((span * i) / (items.length - 1))),
      done: false,
    }))
  }
  return { title: title.slice(0, 90), kind, note: note.trim(), steps, reviewFrom: start }
}
export function due(g, d) {
  return (
    validDate(d) &&
    g.steps.some((s) => !s.done && s.date >= d) &&
    plus(g.reviewFrom || g.steps[0].date, 28) <= d
  )
}
export function revised(g, d, dir) {
  const minutes = (s) => / per (\d+) min ·/.exec(s.text)
  let changed = false
  const steps = g.steps.map((s) => {
    if (g.kind !== 'habit' || !dir || s.done || s.date < d || !minutes(s)) return s
    const n = +minutes(s)[1],
      next = Math.max(1, Math.min(1440, n + dir * Math.ceil(n / 5)))
    if (next !== n) changed = true
    return { ...s, text: s.text.replace(minutes(s)[0], ' per ' + next + ' min ·') }
  })
  const first = steps.find((s) => !s.done && s.date >= d && minutes(s))
  return {
    ...g,
    steps,
    reviewFrom: d,
    title: changed ? g.title.replace(/ per \d+ min ·/, minutes(first)[0]) : g.title,
  }
}
