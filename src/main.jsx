import { areas, days, obstacles, infer, generate, due, revised } from './coach.mjs'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Users,
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  CircleHelp,
  Copy,
  Share2,
  LogOut,
  Download,
  CalendarDays,
  ChartNoAxesColumn,
  Target,
  Flag,
  KeyRound,
  UserRoundPlus,
  X,
  CalendarPlus,
  Trash2,
  Pencil,
  BookOpen,
  Plane,
  Footprints,
  Coins,
  Repeat,
  Hash,
  MapPin,
  LayoutGrid,
  NotebookPen,
  Star,
} from 'lucide-react'
import {
  first,
  last,
  validDate,
  startDate,
  today,
  monthName,
  fmt,
  byMonth,
  count,
  percent,
  plan,
  calendarFile,
  plus,
} from './plan.mjs'
import './style.css'
import { personal } from './personal.js'

const localPlan = document.documentElement.dataset.mode !== 'groups'
const memoryKey = localPlan ? 'vamos-2027:' + new URL('.', location.href).pathname : 'passo'

async function api(path, body, method = body ? 'POST' : 'GET') {
  if (localPlan) return personal(path, body, method)
  const r = await fetch('/api/' + path, {
    method,
    headers: { 'X-Passo': '2027', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!r.headers.get('content-type')?.includes('application/json'))
    throw Error(
      'Server dei gruppi non disponibile. Apri la versione personale o avvia il server del planner.',
    )
  const data = await r.json()
  if (!r.ok) throw Error(data.error)
  return data
}
const fail = (e) =>
  e instanceof TypeError ? 'Connessione assente. Controlla la rete e riprova.' : e.message
const remember = () => {
  try {
    return JSON.parse(localStorage.getItem(memoryKey) || '{}')
  } catch {
    return {}
  }
}
const invite = () =>
  localPlan ? undefined : location.hash.match(/^#([A-F0-9]{10})$/i)?.[1]?.toUpperCase()
function Logo() {
  return (
    <div className="logo">
      <img alt="" src="./vamos.svg" />
      Vamos 2027
    </div>
  )
}
function Icon({ label, children, className = '', ...rest }) {
  return (
    <button
      type="button"
      className={'circle ' + className}
      title={label}
      aria-label={label}
      {...rest}
    >
      {children}
    </button>
  )
}
function Alert({ error }) {
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null
}
function Dialog({ close, title, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inside">
        <div className="between">
          <h2>{title}</h2>
          <Icon label="Chiudi" onClick={close}>
            <X />
          </Icon>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Help({ close, demo }) {
  return (
    <Dialog title="Come funziona" close={close}>
      <div className="stack guide">
        {[
          [
            Users,
            localPlan ? 'Crea un piano personale' : 'Crea un gruppo',
            localPlan
              ? 'Scegli una password di almeno 8 caratteri. I dati restano in questo browser. Se cancelli i dati del sito, perdi il piano.'
              : 'Scegli un nome e invita gli amici con il link o il codice. Se hai un invito, seleziona “Unisciti”.',
          ],
          [
            Target,
            'Scegli un obiettivo',
            'Scegli un’area e racconta cosa vuoi migliorare. Vamos ti propone azioni e date che puoi modificare.',
          ],
          [
            CalendarDays,
            'Organizza le settimane',
            'Adatta le date e i passi al tuo ritmo. Puoi importarli nel calendario del telefono.',
          ],
          [
            ChartNoAxesColumn,
            'Segna i progressi',
            localPlan
              ? 'Scarica il PDF per tenere una copia dei tuoi obiettivi e dei progressi.'
              : 'Il gruppo vede nickname, titoli e progressi. Passi, date e appunti sono personali. Puoi scaricare tutto in PDF.',
          ],
        ].map(([I, h, t]) => (
          <div className="line" key={h}>
            <I />
            <div>
              <strong>{h}</strong>
              <p>{t}</p>
            </div>
          </div>
        ))}
        <button className="primary" onClick={() => demo(0)}>
          Esplora un esempio <ArrowUpRight />
        </button>
      </div>
    </Dialog>
  )
}
function Entry({ enter, demo, initialError }) {
  const [mode, modeSet] = useState(invite() ? 'join' : remember().nick ? 'login' : 'create')
  const [help, setHelp] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(initialError)
  const [v, set] = useState({
    code: invite() || remember().code || '',
    group: '',
    nick: remember().nick || '',
    pin: '',
    password: '',
  })
  const [visible, show] = useState(false)
  const create = mode === 'create',
    login = mode === 'login'
  function switchMode(next) {
    modeSet(next)
    setError('')
    show(false)
    set({
      ...v,
      pin: '',
      password: '',
      code: next === 'login' ? remember().code || v.code : invite() || '',
      nick: next === 'login' ? remember().nick || v.nick : localPlan ? '' : v.nick,
    })
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (!v.nick.trim()) return setError('Scrivi il tuo nickname.')
    if (localPlan && (!v.password.trim() || [...v.password].length < 8))
      return setError('Usa una password di almeno 8 caratteri.')
    if (!localPlan && !/^[0-9]{6}$/.test(v.pin))
      return setError('Il PIN deve contenere esattamente 6 cifre, senza lettere o spazi.')
    if (!localPlan && !create && !/^[0-9A-F]{10}$/.test(v.code))
      return setError('Controlla il codice di 10 caratteri che hai ricevuto dal gruppo.')
    setBusy(true)
    setError('')
    try {
      const data = await api(mode, v)
      try {
        localStorage.setItem(memoryKey, JSON.stringify({ code: data.code, nick: data.nick }))
      } catch {}
      history.replaceState(null, '', location.pathname)
      enter(data, !login)
    } catch (e) {
      setError(fail(e))
      setBusy(false)
    }
  }
  const secret = localPlan ? 'password' : 'pin'
  const secretLabel = localPlan ? 'password' : 'PIN'
  const field = (k, label, hint, I, max) => (
    <label key={k} htmlFor={'access-' + k}>
      {label}
      <span className="input">
        <I />
        <input
          name={k}
          id={'access-' + k}
          required
          maxLength={max}
          placeholder={hint}
          value={v[k]}
          onChange={(e) => {
            setError('')
            set({ ...v, [k]: k === 'code' ? e.target.value.toUpperCase().trim() : e.target.value })
          }}
          autoComplete={
            k === secret
              ? login
                ? 'current-password'
                : 'new-password'
              : k === 'nick'
                ? 'username'
                : 'off'
          }
          inputMode={k === 'pin' ? 'numeric' : 'text'}
          type={k === secret && !visible ? 'password' : 'text'}
        />
        {k === secret && (
          <Icon
            label={(visible ? 'Nascondi ' : 'Mostra ') + secretLabel}
            onClick={() => show(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Icon>
        )}
      </span>
    </label>
  )
  return (
    <main className="shell entry">
      <header>
        <Logo />
        <div className="line actions">
          <button className="help" aria-label="Come funziona" onClick={() => setHelp(true)}>
            <CircleHelp />
            <span>Come funziona</span>
          </button>
          <button
            className="pill black"
            disabled={busy}
            onClick={() => switchMode(login ? 'create' : 'login')}
          >
            {login ? (localPlan ? 'Nuovo piano' : 'Registrati') : 'Accedi'} <ArrowUpRight />
          </button>
        </div>
      </header>
      <div className="split">
        <section className="cover">
          <div className="badge">
            <Star fill="currentColor" /> Buoni propositi
          </div>
          <div className="notch">
            <Icon className="black" label="Esplora un esempio" onClick={() => demo(0)}>
              <ArrowUpRight />
            </Icon>
          </div>
          <div className="caption">
            <h1>
              Il tuo 2027,
              <br />
              <b>un passo alla volta.</b>
            </h1>
            <div className="glass">
              {[
                [Target, 'Obiettivi'],
                [CalendarDays, 'Calendario'],
                [ChartNoAxesColumn, 'Progressi'],
              ].map(([I, label], i) => (
                <button key={i} onClick={() => demo(i)} title={'Anteprima · ' + label}>
                  <span className="disc">
                    <I />
                  </span>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className="access">
          <h2>
            {login ? (
              <>
                <span>Accedi</span> a Vamos 2027
              </>
            ) : (
              <>
                <span>Il tuo</span> {localPlan ? 'piano' : 'gruppo'}
              </>
            )}
          </h2>
          {localPlan ? (
            <p>
              {login
                ? 'Inserisci il nickname e la password che hai scelto in questo browser.'
                : 'Scegli un nickname e crea la tua password. Il piano si salva solo in questo browser.'}
            </p>
          ) : login ? (
            <p>Usa il codice, il nickname e il PIN scelto quando sei entrato nel gruppo.</p>
          ) : (
            <div className="segments">
              <button disabled={busy} aria-pressed={create} onClick={() => switchMode('create')}>
                <Plus />
                Crea gruppo
              </button>
              <button disabled={busy} aria-pressed={!create} onClick={() => switchMode('join')}>
                <UserRoundPlus />
                Unisciti
              </button>
            </div>
          )}
          <form className="stack" onSubmit={submit}>
            {!localPlan &&
              (create
                ? field('group', 'Nome del gruppo', 'Es. Amici di sempre', Users, 40)
                : field('code', 'Codice del gruppo', '10 caratteri', KeyRound))}
            {field('nick', 'Il tuo nickname', 'Es. Giulia', UserRound, 24)}
            {localPlan
              ? field(
                  'password',
                  login ? 'Password' : 'Crea una password',
                  'Almeno 8 caratteri',
                  LockKeyhole,
                )
              : field(
                  'pin',
                  login ? 'PIN personale' : 'Scegli il tuo PIN',
                  '6 cifre, solo numeri',
                  LockKeyhole,
                )}
            <Alert error={error} />
            <button className="primary" disabled={busy}>
              {busy
                ? 'Un momento…'
                : create
                  ? localPlan
                    ? 'Crea il piano'
                    : 'Crea il gruppo'
                  : login
                    ? 'Accedi'
                    : 'Unisciti al gruppo'}
              <ArrowRight />
            </button>
          </form>
          <div className="privacy">
            <LockKeyhole />
            {localPlan
              ? 'Conserva la password. Non è possibile recuperarla.'
              : login
                ? 'Il PIN è personale. Non condividerlo.'
                : create
                  ? 'Solo chi ha il codice può unirsi al gruppo.'
                  : 'Conserva il PIN per i prossimi accessi.'}
          </div>
        </section>
      </div>
      {help && <Help close={() => setHelp(false)} demo={demo} />}
    </main>
  )
}

const kinds = {
  once: ['Evento singolo', 'Una cosa da fare in un giorno preciso.', MapPin],
  habit: ['Abitudine', 'Un impegno settimanale, fisso o crescente.', Repeat],
  total: ['Traguardo', 'Una quantità da raggiungere entro una data.', Hash],
}
const examples = [
  [BookOpen, 'Leggere 12 libri', 'total', 'Leggere', 'libri', 12],
  [Plane, 'Visitare Lisbona', 'once'],
  [Footprints, 'Camminare di più', 'habit', 'Camminare per', 'minuti', 90, 30],
  [Coins, 'Risparmiare 600 €', 'total', 'Mettere da parte', '€', 600],
]
const initial = () => ({
  title: '',
  kind: 'habit',
  start: startDate(),
  end: '',
  action: '',
  unit: '',
  low: 1,
  high: 1,
  note: '',
})
function DateField({ label, value, set, min = first }) {
  return (
    <label>
      {label}
      <input
        type="date"
        min={min}
        max={last}
        required
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  )
}
function Annotation({ value, set }) {
  return (
    <label>
      Annotazioni private
      <textarea
        value={value}
        onChange={(e) => set(e.target.value)}
        maxLength={3000}
        rows="3"
        placeholder="Cosa ti motiva? Cosa vuoi ricordare?"
      />
    </label>
  )
}
function Picks({ items, value, choose }) {
  return (
    <div className="picks">
      {items.map((s, i) => {
        const active = Array.isArray(value) ? value.includes(s) : value === s
        return (
          <button key={i} type="button" aria-pressed={active} onClick={() => choose(s, i)}>
            {s}
            {active && <Check />}
          </button>
        )
      })}
    </div>
  )
}
function Guide({ draft, setDraft, save, cancel, manual }) {
  const { q, page, result } = draft
  const [error, failStep] = useState(''),
    [busy, wait] = useState(false)
  const patch = (o) => setDraft({ ...draft, ...o })
  const update = (o) => patch({ q: { ...q, ...o }, result: null })
  const habit = q.kind === 'habit',
    total = q.kind === 'total'
  const field = (key, label, max = 70, num = false) => (
    <label>
      {label}
      <input
        required={key !== 'budget'}
        type={num ? 'number' : 'text'}
        min={num ? 1 : undefined}
        max={num ? max : undefined}
        maxLength={num ? undefined : max}
        value={q[key] ?? ''}
        onChange={(e) => update({ [key]: e.target.value })}
      />
    </label>
  )
  const dates = (
    <div className="pair">
      <DateField label="Inizio" value={q.start} set={(start) => update({ start })} />
      <DateField
        label={habit ? 'Fino al' : total ? 'Scadenza' : 'Data dell’evento'}
        value={q.end}
        min={q.start}
        set={(end) => update({ end })}
      />
    </div>
  )
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const choices = q.areas.length > 1
  const sequence = [
    'area',
    ...(choices ? ['priority'] : []),
    'wish',
    'action',
    ...(habit ? ['base', 'duration', 'frequency'] : []),
    'schedule',
    'barrier',
    'plan',
  ]
  const pos = sequence.indexOf(page)
  const phase = ['area', 'priority', 'wish'].includes(page)
    ? 0
    : ['schedule', 'barrier'].includes(page)
      ? 2
      : page === 'plan'
        ? 3
        : 1
  function go(next, changes = {}) {
    failStep('')
    patch({ page: next, ...changes })
    window.scrollTo(0, 0)
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    try {
      let changes = {}
      if (page === 'area') {
        if (!q.areas.length) throw Error('Scegli almeno un’area.')
        if (!choices) changes.q = { ...q, area: q.areas[0] }
      }
      if (page === 'wish') {
        if (!q.wish?.trim()) throw Error('Scrivi o scegli un desiderio.')
        if (q.wish.trim() !== q.title)
          changes = { q: { ...q, ...infer(q.wish.trim()) }, result: null }
      }
      if (page === 'action' && !q.action.trim() && q.kind !== 'once')
        throw Error('Indica un’azione.')
      if (page === 'schedule') generate(q)
      if (page === 'barrier') changes.result = result || generate(q)
      if (page === 'plan') {
        if (result.steps.some((s) => !validDate(s.date)))
          throw Error('Controlla le date dei passi.')
        if (!result.title.trim() || result.steps.some((s) => !s.text.trim()))
          throw Error('Controlla titolo e passi.')
        wait(true)
        await save(result)
        return
      }
      go(sequence[pos + 1], changes)
    } catch (e) {
      wait(false)
      failStep(e.message)
    }
  }
  const headings = {
    area: 'Cosa vorresti migliorare nel 2027?',
    priority: 'Da dove vuoi iniziare?',
    wish: 'Cosa vorresti cambiare?',
    action: habit
      ? 'Quale azione puoi ripetere?'
      : total
        ? 'Qual è il tuo traguardo?'
        : 'Cosa vuoi realizzare?',
    base: 'Qual è il tuo ritmo oggi?',
    duration: 'Quanto tempo hai ogni volta?',
    frequency: 'Anche in una settimana impegnativa?',
    schedule: habit ? 'Quando ti è più comodo?' : 'Quando vuoi farlo?',
    barrier: 'Cosa potrebbe fermarti?',
    plan: 'Ti sembra fattibile?',
  }
  const adjust = (dir) => {
    const next = { ...q }
    if (habit)
      next.minutes = Math.max(
        1,
        Math.min(1440, +q.minutes + dir * Math.min(5, Math.ceil(q.minutes / 3))),
      )
    else next.total = Math.min(1000000, Math.max(1, +q.total + dir * Math.ceil(q.total / 5)))
    const revised = generate(next)
    patch({
      q: next,
      result: { ...revised, note: result.note === generate(q).note ? revised.note : result.note },
    })
  }
  return (
    <main className="shell wizard">
      <header>
        <Logo />
        <button className="pill" disabled={busy} onClick={cancel}>
          Più tardi <X />
        </button>
      </header>
      <div className="editor panel coach">
        <div className="between minor">
          Il tuo 2027{' '}
          <span>
            {['Desiderio', 'Azione', 'Calendario', 'Piano'][phase]} · {phase + 1} di 4
          </span>
        </div>
        <div className="dots">
          {[0, 1, 2, 3].map((s, i) => (
            <i key={s} className={i <= phase ? 'on' : ''} />
          ))}
        </div>
        <form key={page} className="stack" onSubmit={submit}>
          <h2>{headings[page]}</h2>
          {page === 'area' && (
            <>
              <p>
                Scegli fino a tre aree. Partiamo da un desiderio e troviamo il primo passo da
                mettere in calendario.
              </p>
              <Picks
                items={Object.keys(areas)}
                value={q.areas}
                choose={(s) => {
                  const list = toggle(q.areas, s)
                  if (list.length > 3)
                    return failStep('Hai già scelto tre aree. Toccane una per rimuoverla.')
                  failStep('')
                  patch({ q: { areas: list, area: list[0], wish: '' }, result: null })
                }}
              />
            </>
          )}
          {page === 'priority' && (
            <Picks items={q.areas} value={q.area} choose={(area) => update({ area, wish: '' })} />
          )}
          {page === 'wish' && (
            <>
              <p>{q.area} · Va bene anche un’idea generica.</p>
              <Picks items={areas[q.area]} value={q.wish} choose={(wish) => update({ wish })} />
              {field('wish', 'Il tuo desiderio', 90)}
            </>
          )}
          {page === 'action' && (
            <>
              <p>{q.title}</p>
              <Picks
                items={Object.values(kinds).map((k) => k[0])}
                value={kinds[q.kind][0]}
                choose={(_, i) => update({ kind: Object.keys(kinds)[i], end: q.end || last })}
              />
              <p className="minor">{kinds[q.kind][1]}</p>
              {habit && q.sport && (
                <Picks
                  items={[
                    'Correre',
                    'Camminare',
                    'Andare in palestra',
                    'Nuotare',
                    'Pedalare',
                    'Giocare a calcio',
                    'Non lo so ancora',
                  ]}
                  value={q.action}
                  choose={(action) =>
                    update({ action: action === 'Non lo so ancora' ? 'Camminare' : action })
                  }
                />
              )}
              {!habit && !total ? (
                <>
                  {field('title', 'Evento', 90)}
                  {q.trip && field('budget', 'Budget in euro (facoltativo)', 1000000, true)}
                  <p>Prepareremo anche le tappe che precedono l’evento.</p>
                </>
              ) : (
                field(
                  'action',
                  habit ? 'Azione concreta' : 'Azione, ad esempio “Leggere”',
                  habit ? 48 : 70,
                )
              )}
              {total && (
                <div className="pair">
                  {field('total', 'Totale', 1000000, true)}
                  {field('unit', 'Unità di misura', 32)}
                </div>
              )}
            </>
          )}
          {page === 'base' && (
            <Picks
              items={[
                'Non ho ancora iniziato',
                'Ogni tanto',
                'Una volta a settimana',
                'Due volte a settimana',
                'Tre o più volte a settimana',
              ]}
              value={q.baseline}
              choose={(baseline, i) =>
                update({
                  baseline,
                  base: i,
                  minutes: i < 2 ? 15 : 30,
                  days: [5, 2, 0].slice(0, Math.max(1, i - 1)),
                })
              }
            />
          )}
          {page === 'duration' && (
            <>
              <p>{q.action} · Durata in minuti</p>
              <Picks
                items={[10, 15, 30, 45, 60]}
                value={+q.minutes}
                choose={(minutes) => update({ minutes })}
              />
              {field('minutes', 'Minuti per ogni volta', 1440, true)}
            </>
          )}
          {page === 'frequency' && (
            <>
              <p>
                Quante volte a settimana? In base al tuo ritmo ti suggeriamo di partire da{' '}
                {Math.max(1, q.base - 1)}.
              </p>
              <Picks
                items={[1, 2, 3, 4, 5, 6, 7]}
                value={q.days.length}
                choose={(n) => update({ days: [5, 2, 0, 4, 1, 3, 6].slice(0, n) })}
              />
            </>
          )}
          {page === 'schedule' && (
            <>
              {habit && (
                <>
                  <p>Scegli i giorni · {q.days.length} su 7</p>
                  <Picks
                    items={days}
                    value={q.days.map((i) => days[i])}
                    choose={(_, i) => update({ days: toggle(q.days, i) })}
                  />
                  <Picks
                    items={['Mattina', 'Pausa pranzo', 'Pomeriggio', 'Sera', 'Orario libero']}
                    value={q.slot}
                    choose={(slot) => update({ slot })}
                  />
                </>
              )}
              {dates}
            </>
          )}
          {page === 'barrier' && (
            <>
              <Picks
                items={Object.keys(obstacles)}
                value={q.obstacle}
                choose={(obstacle) => update({ obstacle })}
              />
              <p className="tip">{obstacles[q.obstacle]}</p>
            </>
          )}
          {page === 'plan' && (
            <>
              <label>
                Titolo {localPlan ? '' : 'visibile al gruppo'}
                <input
                  required
                  maxLength={90}
                  value={result.title}
                  onChange={(e) => patch({ result: { ...result, title: e.target.value } })}
                />
              </label>
              <div className="tip stack">
                <strong>
                  {result.steps.length} {result.steps.length === 1 ? 'passo' : 'passi'} in
                  calendario
                </strong>
                {result.steps.slice(0, 4).map((s, i) => (
                  <span key={i}>
                    {validDate(s.date) && fmt(s.date)} · {s.text}
                  </span>
                ))}
                {habit && result.steps.length >= 4 && <b>Primo traguardo · Completa 4 sessioni</b>}
              </div>
              {(habit || total) && (
                <>
                  <p className="minor">
                    Puoi rigenerare il piano prima di personalizzare le tappe.
                  </p>
                  <div className="picks">
                    {[-1, 1].map((d) => (
                      <button
                        type="button"
                        key={d}
                        disabled={
                          d < 0
                            ? (habit ? q.minutes : q.total) <= 1
                            : habit
                              ? q.minutes >= 1440
                              : q.total >= 1000000
                        }
                        onClick={() => adjust(d)}
                      >
                        {d < 0 ? 'Più semplice' : 'Più sfidante'}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <details>
                <summary>Personalizza passi e date</summary>
                <StepInputs
                  steps={result.steps}
                  set={(steps) => patch({ result: { ...result, steps } })}
                />
              </details>
              <Annotation
                value={result.note}
                set={(note) => patch({ result: { ...result, note } })}
              />
            </>
          )}
          <Alert error={error} />
          <div className="line">
            {pos > 0 && (
              <Icon label="Indietro" disabled={busy} onClick={() => go(sequence[pos - 1])}>
                <ArrowLeft />
              </Icon>
            )}
            <button className="primary" disabled={busy}>
              {page === 'plan'
                ? 'Mi sembra fattibile · Salva'
                : page === 'barrier'
                  ? 'Mostra il piano'
                  : 'Continua'}
              <ArrowRight />
            </button>
          </div>
          {page === 'area' && (
            <button type="button" className="pill" onClick={manual}>
              Ho già un piano · Inserimento manuale
            </button>
          )}
        </form>
      </div>
    </main>
  )
}
function Review({ goal, save }) {
  const [level, setLevel] = useState(''),
    [block, setBlock] = useState(''),
    [dir, setDir] = useState(0),
    [busy, wait] = useState(false),
    [error, setError] = useState('')
  const d = today(),
    past = goal.steps.filter((s) => s.date >= plus(d, -28) && s.date < d)
  const next = revised(goal, d, dir)
  const [custom, setCustom] = useState(null)
  const upcoming = (s) => !s.done && s.date >= d
  const future = next.steps.filter(upcoming)
  const automatic = goal.steps.some((s, i) => s !== next.steps[i])
  return (
    <details className="tip">
      <summary>Revisione · Come sta andando?</summary>
      <div className="stack">
        <p>
          Ultime quattro settimane · {count(past)} di {past.length} passi completati
        </p>
        <strong>Quanto è stato difficile?</strong>
        <Picks
          items={['Facile', 'Gestibile', 'Difficile']}
          value={level}
          choose={(s) => {
            setLevel(s)
            setDir(s === 'Difficile' ? -1 : s === 'Facile' ? 1 : 0)
            setCustom(null)
          }}
        />
        <strong>Cosa ti ha ostacolato?</strong>
        <Picks items={Object.keys(obstacles)} value={block} choose={setBlock} />
        {block && <p>{obstacles[block]}</p>}
        <strong>Che ritmo vuoi tenere?</strong>
        <Picks
          items={['Semplifica', 'Mantieni', 'Aumenta']}
          value={['Semplifica', 'Mantieni', 'Aumenta'][dir + 1]}
          choose={(_, i) => {
            setDir(i - 1)
            setCustom(null)
          }}
        />
        {dir !== 0 && (
          <>
            {automatic ? (
              <p>Nuova proposta · {next.title}</p>
            ) : (
              <p>Modifica qui sotto le tappe future per adattare il carico.</p>
            )}
            <StepInputs steps={custom || future} set={setCustom} />
          </>
        )}
        <Alert error={error} />
        <button
          className="primary"
          disabled={busy || !block || !level || !!(dir && !automatic && !custom)}
          onClick={async () => {
            wait(true)
            try {
              const steps = custom
                ? [...goal.steps.filter((s) => !upcoming(s)), ...custom].sort((a, b) =>
                    a.date.localeCompare(b.date),
                  )
                : next.steps
              if (
                steps.length > 366 ||
                steps.some((s) => !validDate(s.date) || !s.text.trim()) ||
                custom?.some((s) => s.date < d)
              )
                throw Error('Controlla le date future e i testi. Massimo 366 passi.')
              await save({ ...next, steps })
            } catch (e) {
              setError(e.message)
              wait(false)
            }
          }}
        >
          Conferma revisione
        </button>
      </div>
    </details>
  )
}
function Wizard({ save, cancel, code }) {
  const [q, setQ] = useState(initial),
    [page, setPage] = useState(0),
    [steps, setSteps] = useState([])
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const update = (o) => setQ({ ...q, ...o }),
    habit = q.kind === 'habit',
    once = q.kind === 'once'
  function field(k, name, hint, num = false) {
    return (
      <label>
        {name}
        <input
          required={k !== 'action'}
          type={num ? 'number' : 'text'}
          inputMode={num ? 'numeric' : 'text'}
          min={num ? 1 : undefined}
          max={num ? 1000000 : undefined}
          maxLength={k === 'title' ? 90 : k === 'unit' ? 32 : 70}
          value={q[k]}
          onChange={(e) => update({ [k]: e.target.value })}
          placeholder={hint}
        />
      </label>
    )
  }
  function go(n) {
    setError('')
    setPage(n)
    window.scrollTo(0, 0)
  }
  async function next(e) {
    e.preventDefault()
    try {
      if (page === 0) {
        if (!q.title.trim()) throw Error('Scrivi il tuo obiettivo.')
        go(1)
      } else if (page === 1) {
        setSteps(plan(q))
        go(2)
      } else {
        setBusy(true)
        await save({ title: q.title, note: q.note, kind: q.kind, steps })
      }
    } catch (e) {
      setBusy(false)
      setError(fail(e))
    }
  }
  return (
    <main className="shell wizard">
      <header>
        <Logo />
        <button className="pill" onClick={cancel} disabled={busy}>
          Vai al piano <X />
        </button>
      </header>
      <div className="editor panel">
        <div className="between minor">
          Nuovo obiettivo <span>{page + 1} di 3</span>
        </div>
        <div className="dots">
          {[0, 1, 2].map((n) => (
            <i key={n} className={n <= page ? 'on' : ''} />
          ))}
        </div>
        <form onSubmit={next} className="stack" key={page}>
          <h2>
            {
              [
                'Cosa vuoi fare nel 2027?',
                once ? 'Quando lo farai?' : 'Qual è il tuo ritmo?',
                'Ecco il tuo piano',
              ][page]
            }
          </h2>
          {page === 0 ? (
            <>
              {field('title', 'Il tuo obiettivo', 'Es. Imparare lo spagnolo')}
              <div className="chips">
                {examples.map(([I, t, kind, action = '', unit = '', high = 1, low = 1]) => (
                  <button
                    type="button"
                    className="pill"
                    key={t}
                    onClick={() => update({ title: t, kind, action, unit, low, high })}
                  >
                    <I />
                    {t}
                  </button>
                ))}
              </div>
              <div className="choices">
                {Object.entries(kinds).map(([k, [name, text, I]]) => (
                  <button
                    type="button"
                    key={k}
                    aria-pressed={q.kind === k}
                    onClick={() => update({ kind: k })}
                  >
                    <I />
                    <div>
                      <strong>{name}</strong>
                      <small>{text}</small>
                    </div>
                    {q.kind === k && <Check />}
                  </button>
                ))}
              </div>
              <p className="minor">
                Il gruppo vedrà il titolo e i progressi. Date e appunti restano privati.
              </p>
            </>
          ) : page === 1 ? (
            <>
              <strong>{q.title}</strong>
              {once ? (
                <DateField
                  label="Data in calendario"
                  value={q.end}
                  set={(end) => update({ end })}
                />
              ) : (
                <>
                  <div className="pair">
                    <DateField label="Inizio" value={q.start} set={(start) => update({ start })} />
                    <DateField
                      label="Scadenza"
                      min={q.start || first}
                      value={q.end}
                      set={(end) => update({ end })}
                    />
                  </div>
                  {field(
                    'action',
                    'Azione (facoltativa)',
                    habit ? 'Es. Studiare per' : 'Es. Mettere da parte',
                  )}
                  <div className="pair">
                    {habit && field('low', 'Prima settimana', '10', true)}
                    {field('high', habit ? 'Ultima settimana' : 'Totale', '30', true)}
                    {!habit && field('unit', 'Unità di misura', 'Es. €')}
                  </div>
                  {habit && field('unit', 'Unità di misura', 'Es. minuti')}
                  <p>
                    {habit
                      ? 'Per un ritmo costante, inserisci la stessa quantità nei due campi. Se scegli una sola settimana vale la quantità finale.'
                      : 'Distribuiremo il totale in tappe intere con cadenza al massimo settimanale.'}
                  </p>
                </>
              )}
              <Annotation value={q.note} set={(note) => update({ note })} />
            </>
          ) : (
            <>
              <strong>{q.title}</strong>
              <p>
                {steps.length === 1 ? 'Un appuntamento' : steps.length + ' tappe'} in calendario.
                Puoi cambiare ogni voce e data anche dopo il salvataggio.
              </p>
              <StepInputs steps={steps} set={setSteps} />
            </>
          )}
          <Alert error={error} />
          <div className="line">
            {page > 0 && (
              <Icon label="Indietro" disabled={busy} onClick={() => go(page - 1)}>
                <ArrowLeft />
              </Icon>
            )}
            <button disabled={busy} className="primary">
              {['Continua', 'Mostra il piano', 'Salva obiettivo'][page]} <ArrowRight />
            </button>
          </div>
        </form>
      </div>
      <p className="codeHint">
        {localPlan ? (
          'Il piano resta in questo browser'
        ) : (
          <>
            Codice del gruppo <b>{code}</b> · Conserva anche il tuo PIN
          </>
        )}
      </p>
    </main>
  )
}
function StepInputs({ steps, set }) {
  function patch(i, data) {
    set(steps.map((s, j) => (i === j ? { ...s, ...data } : s)))
  }
  return (
    <div className="stepInputs">
      {steps.map((s, i) => (
        <div key={i} className="stepEdit">
          {(!i || s.date.slice(0, 7) !== steps[i - 1].date.slice(0, 7)) && validDate(s.date) && (
            <strong>{monthName(s.date)}</strong>
          )}
          <div className="line">
            <input
              aria-label={'Passo ' + (i + 1)}
              required
              maxLength={180}
              value={s.text}
              onChange={(e) => patch(i, { text: e.target.value })}
            />
            {steps.length > 1 && (
              <Icon label="Rimuovi passo" onClick={() => set(steps.filter((_, j) => i !== j))}>
                <X />
              </Icon>
            )}
          </div>
          <input
            aria-label={'Data del passo ' + (i + 1)}
            type="date"
            min={first}
            max={last}
            required
            value={s.date}
            onChange={(e) => patch(i, { date: e.target.value })}
          />
        </div>
      ))}
      {steps.length < 366 && (
        <button
          type="button"
          className="pill"
          onClick={() => set([...steps, { date: steps.at(-1).date, text: '', done: false }])}
        >
          <Plus /> Aggiungi un passo
        </button>
      )}
    </div>
  )
}

function downloadCalendar(g) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([calendarFile(g, location.hostname)], { type: 'text/calendar;charset=utf-8' }),
  )
  a.download = 'Vamos-2027-' + g.id + '.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
function Edit({ goal, save, remove, close }) {
  const [g, set] = useState(goal),
    [ask, confirm] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  async function send(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await (ask ? remove : save)(g)
      close()
    } catch (e) {
      setError(fail(e))
      setBusy(false)
    }
  }
  return (
    <Dialog title={ask ? 'Eliminare l’obiettivo?' : 'Modifica obiettivo'} close={close}>
      <form className="stack" onSubmit={send}>
        {ask ? (
          <p>Perderai tutti i passi e le annotazioni di “{g.title}”.</p>
        ) : (
          <>
            <label>
              Titolo
              <input
                required
                maxLength={90}
                value={g.title}
                onChange={(e) => set({ ...g, title: e.target.value })}
              />
            </label>
            <Annotation value={g.note} set={(note) => set({ ...g, note })} />
            <StepInputs steps={g.steps} set={(steps) => set({ ...g, steps })} />
          </>
        )}
        <Alert error={error} />
        <button className={'primary ' + (ask ? 'danger' : '')} disabled={busy}>
          {ask ? 'Elimina definitivamente' : 'Salva modifiche'}
        </button>
        <button type="button" className="pill" disabled={busy} onClick={() => confirm(!ask)}>
          {ask ? (
            'Annulla'
          ) : (
            <>
              <Trash2 />
              Elimina obiettivo
            </>
          )}
        </button>
      </form>
    </Dialog>
  )
}
function Meter({ done, total }) {
  return (
    <div className="meter">
      <div style={{ width: percent(done, total) + '%' }} />
    </div>
  )
}
function Task({ s, g, toggle, busy, showTitle = false }) {
  return (
    <button aria-pressed={s.done} className="task" disabled={busy} onClick={() => toggle(g, s.i)}>
      <span className="check">{s.done && <Check />}</span>
      <div>
        {showTitle && g.title !== s.text && <small>{g.title}</small>}
        <span>{s.text}</span>
      </div>
      <time>{fmt(s.date)}</time>
    </button>
  )
}
function Goal({ g, toggle, busy, edit, save }) {
  const next = g.steps.find((s) => !s.done),
    done = count(g.steps)
  const [open, setOpen] = useState((next || g.steps[0]).date.slice(0, 7))
  useEffect(() => {
    if (open && !g.steps.some((s) => s.date.startsWith(open)))
      setOpen((next || g.steps[0]).date.slice(0, 7))
  }, [g])
  return (
    <article className="panel goal" data-kind={g.kind}>
      <div className="between minor">
        <span className="line">
          <Flag />
          {kinds[g.kind][0]}
        </span>
        <Icon label="Modifica obiettivo" onClick={() => edit(g)}>
          <Pencil />
        </Icon>
      </div>
      <h3>{g.title}</h3>
      {save && due(g, today()) && <Review key={g.rev} goal={g} save={save} />}
      <div className="between">
        <span>
          {g.steps.length === 1
            ? done
              ? 'Completato'
              : 'Da fare'
            : done + ' di ' + g.steps.length + ' passi'}
        </span>
        <b>{percent(done, g.steps.length)}%</b>
      </div>
      <Meter done={done} total={g.steps.length} />
      {Object.entries(byMonth(g.steps)).map(([m, list]) => (
        <div key={m} className="month">
          <button
            className="between"
            aria-expanded={m === open}
            onClick={() => setOpen(open === m ? '' : m)}
          >
            {monthName(list[0].date)}
            <span className="line minor">
              {count(list)}/{list.length}
              <ChevronDown />
            </span>
          </button>
          {open === m && list.map((s) => <Task key={s.i} {...{ s, g, toggle, busy }} />)}
        </div>
      ))}
      {g.note && (
        <p className="note">
          <NotebookPen />
          {g.note}
        </p>
      )}
      <button className="pill" onClick={() => downloadCalendar(g)}>
        <CalendarPlus />
        Esporta calendario (.ics)
      </button>
    </article>
  )
}
function Calendar({ goals, toggle, busy, selectedDay }) {
  const items = goals
    .flatMap((g) => g.steps.map((s, i) => ({ s: { ...s, i }, g })))
    .sort((a, b) => a.s.date.localeCompare(b.s.date))
  const [day, set] = useState(
    () =>
      selectedDay ||
      (
        items.find((x) => !x.s.done && x.s.date >= startDate()) ||
        items.find((x) => !x.s.done) ||
        items[0]
      )?.s.date ||
      startDate(),
  )
  const m = day.slice(0, 7),
    month = Number(m.slice(-2)),
    start = m + '-01'
  const inMonth = items.filter((x) => x.s.date.startsWith(m))
  const selected = inMonth.filter((x) => x.s.date === day)
  function move(n) {
    const next = '2027-' + String(month + n).padStart(2, '0')
    set(items.find((x) => x.s.date.startsWith(next))?.s.date || next + '-01')
  }
  return (
    <div className="columns">
      <section className="panel cal">
        <div className="between">
          <h3>{monthName(day)} 2027</h3>
          <div className="line">
            <Icon label="Mese precedente" disabled={month === 1} onClick={() => move(-1)}>
              <ChevronLeft />
            </Icon>
            <Icon label="Mese successivo" disabled={month === 12} onClick={() => move(1)}>
              <ChevronRight />
            </Icon>
          </div>
        </div>
        <div className="days">
          {['Lu', 'Ma', 'Me', 'Gi', 'Ve', 'Sa', 'Do'].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: (new Date(start).getUTCDay() + 6) % 7 }, (_, i) => (
            <span key={'x' + i} />
          ))}
          {Array.from({ length: new Date(Date.UTC(2027, month, 0)).getUTCDate() }, (_, i) => {
            const d = plus(start, i),
              steps = inMonth.filter((x) => x.s.date === d)
            return (
              <button
                key={d}
                aria-label={fmt(d) + ' · ' + steps.length + ' in programma'}
                aria-pressed={day === d}
                className={d === today() ? 'today' : ''}
                onClick={() => set(d)}
              >
                {i + 1}
                {steps.length > 0 && <i className={steps.every((x) => x.s.done) ? 'done' : ''} />}
              </button>
            )
          })}
        </div>
        <div className="legend">
          <span>Da fare</span>
          <span>Completati</span>
        </div>
      </section>
      <div className="stack">
        <section className="panel">
          <h3>{fmt(day, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
          {!selected.length && <p>Nessun passo in programma.</p>}
          {selected.map(({ g, s }) => (
            <Task key={g.id + '-' + s.i} {...{ g, s, toggle, busy }} showTitle />
          ))}
        </section>
        <section className="panel">
          <h3>Tutto il mese</h3>
          {!inMonth.length && <p>Non ci sono ancora passi per questo mese.</p>}
          {inMonth.map(({ g, s }) => (
            <Task key={g.id + '-' + s.i} {...{ g, s, toggle, busy }} showTitle />
          ))}
        </section>
      </div>
    </div>
  )
}
function Invite({ data, preview }) {
  const [message, set] = useState('')
  const url = location.origin + '/#' + data.code
  async function send(share) {
    set('')
    try {
      if (share && navigator.share)
        await navigator.share({
          title: 'Vamos 2027',
          text: 'Unisciti al gruppo “' + data.group + '” su Vamos 2027. Codice ' + data.code,
          url,
        })
      else {
        await navigator.clipboard.writeText(share ? url : data.code)
        set(share ? 'Link copiato' : 'Codice copiato')
      }
    } catch (e) {
      if (e.name !== 'AbortError') set(share ? url : 'Seleziona il codice qui sopra per copiarlo.')
    }
  }
  return (
    <div className="panel black invite">
      <span className="line">
        <Users /> {data.group}
      </span>
      <small>Codice del gruppo</small>
      <strong>{data.code}</strong>
      {preview ? (
        <p>Qui potrai invitare gli amici.</p>
      ) : (
        <div className="line">
          <button className="pill" onClick={() => send(false)}>
            <Copy />
            Copia
          </button>
          <button className="pill" onClick={() => send(true)}>
            <Share2 />
            {navigator.share ? 'Invita' : 'Copia link'}
          </button>
        </div>
      )}
      {message && <small role="status">{message}</small>}
    </div>
  )
}
function Group({ data, preview }) {
  return (
    <div className="columns">
      <div className="stack">
        <Invite {...{ data, preview }} />
        <div className="panel">
          <h3>Nel gruppo</h3>
          <p>
            Ognuno vede i titoli degli obiettivi e quanti passi hai completato. Solo tu puoi leggere
            le tue annotazioni.
          </p>
        </div>
      </div>
      <div className="stack">
        {[...data.members]
          .sort((a, b) => Number(b.me) - Number(a.me))
          .map((m) => (
            <article key={m.nick} className="panel member">
              <div className="line">
                <span className="avatar">{[...m.nick][0]}</span>
                <h3>
                  {m.nick}
                  {m.me ? ' (tu)' : ''}
                </h3>
              </div>
              {!m.goals.length && <p>Nessun obiettivo per ora.</p>}
              {m.goals.map(({ title, done, total }, i) => (
                <div key={i}>
                  <div className="between">
                    <strong>{title}</strong>
                    <small>
                      {done}/{total} · {percent(done, total)}%
                    </small>
                  </div>
                  <Meter done={done} total={total} />
                </div>
              ))}
            </article>
          ))}
      </div>
    </div>
  )
}
const tabs = [
  [LayoutGrid, 'Obiettivi'],
  [CalendarDays, 'Calendario'],
  [Users, 'Gruppo'],
]
function Chart({ steps, choose }) {
  const months = Array.from({ length: 12 }, (_, i) => {
    const prefix = '2027-' + String(i + 1).padStart(2, '0')
    const rows = steps
      .filter((s) => s.date.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date))
    return {
      name: monthName(prefix + '-01'),
      n: rows.length,
      done: count(rows),
      first: rows[0]?.date,
    }
  })
  const max = Math.max(...months.map((m) => m.n), 1)
  return (
    <section className="panel chart">
      <h3>Passi per mese</h3>
      <div className="legend">
        <span>Completati</span>
        <span>In programma</span>
      </div>
      <div className="bars">
        {months.map(({ name, n, done, first }) => (
          <button
            key={name}
            disabled={!n}
            onClick={() => choose(first)}
            title={name + ' · ' + done + ' su ' + n}
            aria-label={name + ' · ' + done + ' passi completati su ' + n}
          >
            <small>{n || ''}</small>
            <div style={{ height: Math.max((n / max) * 100, 6) + 'px' }}>
              <i style={{ height: percent(done, n) + '%' }} />
            </div>
            {name[0]}
          </button>
        ))}
      </div>
    </section>
  )
}
function Dashboard({ data, change, logout, add, preview, startTab, refresh }) {
  const [selectedDay, selectDay] = useState(null)
  const progressPreview = preview && startTab === 2
  useEffect(() => {
    if (progressPreview) document.querySelector('.chart')?.scrollIntoView({ block: 'center' })
  }, [progressPreview])
  const [tab, setTab] = useState(progressPreview ? 0 : startTab),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [editing, edit] = useState(null),
    [profile, setProfile] = useState(false)
  const { goals, nick } = data
  const steps = goals.flatMap((g) => g.steps)
  const done = count(steps)
  async function run(fn) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(fail(e))
    } finally {
      setBusy(false)
    }
  }
  function toggle(g, i) {
    run(() =>
      change({ ...g, steps: g.steps.map((s, j) => (j === i ? { ...s, done: !s.done } : s)) }),
    )
  }
  function navigate(i, day = null) {
    selectDay(day)
    setTab(i)
    window.scrollTo(0, 0)
    if (i === 2 && !preview) run(refresh)
  }
  function pdf() {
    run(async () => {
      const { download } = await import('./pdf.js')
      await download(data)
    })
  }
  return (
    <main className="shell board">
      <header>
        <Logo />
        <nav>
          {(localPlan ? tabs.slice(0, 2) : tabs).map(([I, t], i) => (
            <button key={i} aria-pressed={i === tab} onClick={() => navigate(i)}>
              <I />
              {t}
            </button>
          ))}
        </nav>
        {preview ? (
          <button className="pill black" onClick={logout}>
            <span>
              Esci<span className="demoLabel"> dall’esempio</span>
            </span>{' '}
            <X />
          </button>
        ) : (
          <div className="line">
            <Icon label="Scarica PDF" disabled={busy} onClick={pdf}>
              <Download />
            </Icon>
            <button
              className="avatar"
              onClick={() => setProfile(true)}
              aria-label="Profilo e accesso"
            >
              {[...nick][0]}
            </button>
          </div>
        )}
      </header>
      {preview && <p className="preview">Esempio interattivo · Le modifiche non vengono salvate</p>}
      <div className="between boardTitle">
        <h1>
          {tab === 0 ? (
            <>
              <span>Ciao,</span> {nick}
            </>
          ) : tab === 1 ? (
            <>
              <span>Il tuo</span> calendario
            </>
          ) : (
            <>
              <span>Il tuo</span> gruppo
            </>
          )}
        </h1>
        {!preview && (
          <button className="pill black" onClick={add} aria-label="Nuovo obiettivo">
            <Plus />
            <span>Nuovo obiettivo</span>
          </button>
        )}
      </div>
      <Alert error={error} />
      {tab === 0 ? (
        <div className="columns">
          <div className="stack">
            <section className="summary panel">
              <span className="line">
                <Target /> Il mio 2027
              </span>
              <div>
                <h2>{percent(done, steps.length)}%</h2>
                <strong>
                  Passi completati · {done} su {steps.length}
                </strong>
                <Meter done={done} total={steps.length} />
              </div>
            </section>
            {steps.length > 0 && <Chart steps={steps} choose={(day) => navigate(1, day)} />}
            {!localPlan && <Invite {...{ data, preview }} />}
            <button className="pill" disabled={busy} onClick={pdf}>
              <Download />
              Scarica il mio PDF
            </button>
          </div>
          <section className="stack goalList">
            {!goals.length && (
              <div className="panel stack">
                <h3>Il tuo primo obiettivo</h3>
                <p>
                  Parti da un desiderio. Ti aiuteremo a trasformarlo in piccoli passi da mettere in
                  calendario.
                </p>
                {!preview && (
                  <button className="primary" onClick={add}>
                    Aggiungi obiettivo <Plus />
                  </button>
                )}
              </div>
            )}
            {goals.map((g) => (
              <Goal save={preview ? null : change} key={g.id} {...{ g, toggle, busy, edit }} />
            ))}
          </section>
        </div>
      ) : tab === 1 ? (
        <Calendar {...{ goals, toggle, busy, selectedDay }} />
      ) : (
        <Group {...{ data, preview }} />
      )}
      {editing && (
        <Edit
          goal={editing}
          save={change}
          remove={(g) => change(g, true)}
          close={() => edit(null)}
        />
      )}
      {profile && (
        <Dialog title="Il tuo profilo" close={() => setProfile(false)}>
          <div className="stack">
            <strong>{nick}</strong>
            {localPlan ? (
              <p>
                Il piano è salvato solo in questo browser. Se cancelli i dati del sito perderai il
                piano. Conserva la password e scarica una copia in PDF.
              </p>
            ) : (
              <>
                <p>
                  Per rientrare usa questo nickname, il PIN personale e il codice del gruppo.
                  Conserva il PIN, non è previsto il recupero automatico.
                </p>
                <Invite data={data} />
              </>
            )}
            <button
              className="pill"
              onClick={() => {
                setProfile(false)
                run(logout)
              }}
            >
              <LogOut />
              Esci dal profilo
            </button>
          </div>
        </Dialog>
      )}
    </main>
  )
}
function example() {
  const goals = [
    {
      title: 'Camminare di più',
      kind: 'habit',
      note: 'Preparare le scarpe la sera prima.',
      id: 1,
      rev: 1,
      steps: plan({
        title: 'Camminare',
        kind: 'habit',
        start: first,
        end: '2027-02-28',
        action: 'Camminare per',
        low: 30,
        high: 90,
        unit: 'minuti',
      }).map((s, i) => ({ ...s, done: i < 3 })),
    },
    {
      title: 'Visitare Lisbona',
      kind: 'once',
      id: 2,
      rev: 1,
      note: '',
      steps: [{ text: 'Visitare Lisbona', date: '2027-04-10', done: false }],
    },
  ]
  return {
    goals,
    nick: 'Giulia',
    group: localPlan ? undefined : 'Amici di sempre',
    code: 'ESEMPIO',
    members: [
      { nick: 'Giulia', me: true },
      { nick: 'Andrea', goals: [{ title: 'Leggere 12 libri', done: 2, total: 12 }] },
      { nick: 'Sara', goals: [{ title: 'Visitare Torino', done: 1, total: 1 }] },
    ],
  }
}
function sampleState(data) {
  return {
    ...data,
    members: data.members.map((m) =>
      m.me
        ? {
            ...m,
            goals: data.goals.map((g) => ({
              title: g.title,
              total: g.steps.length,
              done: count(g.steps),
            })),
          }
        : m,
    ),
  }
}
const emptyDraft = () => ({ page: 'area', q: { areas: [], wish: '' } })
function App() {
  const [draft, setDraft] = useState(emptyDraft)
  const [data, set] = useState(),
    [view, screen] = useState('board'),
    [error, err] = useState(''),
    [demo, setDemo] = useState(null)
  const version = useRef(0)
  function show(s) {
    screen(s)
    window.scrollTo(0, 0)
  }
  function put(d) {
    version.current++
    set(d)
  }
  async function refresh() {
    const v = version.current,
      d = await api('me')
    if (v === version.current) {
      put(d)
      if (!d) show('board')
    }
  }
  useEffect(() => {
    refresh().catch((e) => {
      err(fail(e))
      set(null)
    })
  }, [])
  useEffect(() => {
    if (localPlan || !data || demo || view !== 'board') return
    const tick = () => {
      if (!document.hidden) refresh().catch(() => {})
    }
    const timer = setInterval(tick, 25000)
    window.addEventListener('focus', tick)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', tick)
    }
  }, [!!data, view, demo])
  useEffect(() => {
    if (view !== 'welcome') return
    const t = setTimeout(
      () => show('new'),
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 1000 : 2400,
    )
    return () => clearTimeout(t)
  }, [view])
  if (data === undefined)
    return (
      <div className="loading">
        <Logo />
      </div>
    )
  if (demo)
    return (
      <Dashboard
        data={sampleState(demo.data)}
        preview
        startTab={demo.i}
        logout={() => {
          setDemo(null)
          window.scrollTo(0, 0)
        }}
        change={(g, del) =>
          setDemo({
            ...demo,
            data: {
              ...demo.data,
              goals: demo.data.goals.flatMap((x) => (x.id === g.id ? (del ? [] : [g]) : [x])),
            },
          })
        }
      />
    )
  if (!data)
    return (
      <Entry
        initialError={error}
        enter={(d, fresh) => {
          setDraft(emptyDraft())
          put(d)
          show(fresh ? 'welcome' : 'board')
        }}
        demo={(i) => {
          setDemo({ data: example(), i })
          window.scrollTo(0, 0)
        }}
      />
    )
  if (view === 'welcome')
    return (
      <button className="welcome" onClick={() => show('new')}>
        <span>{data.nick},</span>
        <b>iniziamo!</b>
      </button>
    )
  if (view === 'new')
    return (
      <Guide
        draft={draft}
        setDraft={setDraft}
        manual={() => show('manual')}
        cancel={() => show('board')}
        save={async (g) => {
          put(await api('goals', g))
          const areas = draft.q.areas.filter((a) => a !== draft.q.area)
          setDraft({ page: 'area', q: { areas, area: areas[0], wish: '' } })
          show('board')
        }}
      />
    )
  if (view === 'manual')
    return (
      <Wizard
        code={data.code}
        cancel={() => show('board')}
        save={async (g) => {
          put(await api('goals', g))
          show('board')
        }}
      />
    )
  return (
    <Dashboard
      data={data}
      startTab={0}
      add={() => show('new')}
      refresh={refresh}
      logout={async () => {
        await api('logout', {})
        setDraft(emptyDraft())
        put(null)
        err('')
      }}
      change={async (g, del) => put(await api('goals/' + g.id, g, del ? 'DELETE' : 'PUT'))}
    />
  )
}
createRoot(document.getElementById('root')).render(<App />)
