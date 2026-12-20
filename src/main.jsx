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

async function api(path, body, method = body ? 'POST' : 'GET') {
  const r = await fetch('/api/' + path, {
    method,
    headers: { 'X-Passo': '2027', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error)
  return data
}
const fail = (e) =>
  e instanceof TypeError ? 'Connessione assente. Controlla la rete e riprova.' : e.message
const remember = () => {
  try {
    return JSON.parse(localStorage.getItem('passo') || '{}')
  } catch {
    return {}
  }
}
const invite = () => location.hash.match(/^#([A-F0-9]{10})$/i)?.[1]?.toUpperCase()
function Logo() {
  return (
    <div className="logo">
      <img alt="" src="/passo.svg" />
      Passo
    </div>
  )
}
function Icon({ label, children, className = '', ...rest }) {
  return (
    <button type="button" className={'circle ' + className} title={label} aria-label={label} {...rest}>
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
            'Crea un gruppo',
            'Scegli un nome e invita gli amici con il link o il codice. Se hai un invito, seleziona “Unisciti”.',
          ],
          [
            Target,
            'Scegli un obiettivo',
            'Puoi fissare una data, costruire un’abitudine o dividere un traguardo in piccole tappe.',
          ],
          [
            CalendarDays,
            'Organizza le settimane',
            'Adatta le date e i passi al tuo ritmo. Puoi importarli nel calendario del telefono.',
          ],
          [
            ChartNoAxesColumn,
            'Segna i progressi',
            'Il gruppo vede nickname, titoli e progressi. Passi, date e appunti sono personali. Puoi scaricare tutto in PDF.',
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
      code: next === 'login' ? remember().code || v.code : invite() || '',
      nick: next === 'login' ? remember().nick || v.nick : v.nick,
    })
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const data = await api(mode, v)
      try {
        localStorage.setItem('passo', JSON.stringify({ code: data.code, nick: data.nick }))
      } catch {}
      history.replaceState(null, '', '/')
      enter(data, !login)
    } catch (e) {
      setError(fail(e))
      setBusy(false)
    }
  }
  const field = (k, label, hint, I, max) => (
    <label>
      {label}
      <span className="input">
        <I />
        <input
          name={k}
          required
          maxLength={max}
          placeholder={hint}
          value={v[k]}
          onChange={(e) =>
            set({
              ...v,
              [k]:
                k === 'code'
                  ? e.target.value.toUpperCase().trim()
                  : k === 'pin'
                    ? e.target.value.replace(/\D/g, '')
                    : e.target.value,
            })
          }
          autoComplete={
            k === 'pin'
              ? login
                ? 'current-password'
                : 'new-password'
              : k === 'nick'
                ? 'username'
                : 'off'
          }
          inputMode={k === 'pin' ? 'numeric' : 'text'}
          type={k === 'pin' && !visible ? 'password' : 'text'}
          minLength={k === 'pin' ? 6 : k === 'code' ? 10 : 1}
        />
        {k === 'pin' && (
          <Icon label={visible ? 'Nascondi PIN' : 'Mostra PIN'} onClick={() => show(!visible)}>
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
          <button className="pill black" onClick={() => switchMode(login ? 'create' : 'login')}>
            {login ? 'Registrati' : 'Accedi'} <ArrowUpRight />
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
                <span>Accedi</span> a Passo
              </>
            ) : (
              <>
                <span>Il tuo</span> gruppo
              </>
            )}
          </h2>
          {login ? (
            <p>Usa il codice del gruppo e i tuoi dati per rientrare.</p>
          ) : (
            <div className="segments">
              <button aria-pressed={create} onClick={() => switchMode('create')}>
                <Plus />
                Crea gruppo
              </button>
              <button aria-pressed={!create} onClick={() => switchMode('join')}>
                <UserRoundPlus />
                Unisciti
              </button>
            </div>
          )}
          <form className="stack" onSubmit={submit}>
            {create
              ? field('group', 'Nome del gruppo', 'Es. Amici di sempre', Users, 40)
              : field('code', 'Codice del gruppo', '10 caratteri', KeyRound, 10)}
            {field('nick', 'Il tuo nickname', 'Es. Giulia', UserRound, 24)}
            {field('pin', login ? 'PIN personale' : 'Crea un PIN personale', '6 cifre', LockKeyhole, 6)}
            <Alert error={error} />
            <button className="primary" disabled={busy}>
              {busy
                ? 'Un momento…'
                : create
                  ? 'Crea il gruppo'
                  : login
                    ? 'Accedi'
                    : 'Unisciti al gruppo'}
              <ArrowRight />
            </button>
          </form>
          <div className="privacy">
            <LockKeyhole />
            {login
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
                <DateField label="Data in calendario" value={q.end} set={(end) => update({ end })} />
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
                {steps.length === 1 ? 'Un appuntamento' : steps.length + ' tappe'} in calendario. Puoi
                cambiare ogni voce e data anche dopo il salvataggio.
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
        Codice del gruppo <b>{code}</b> · Conserva anche il tuo PIN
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
  a.download = 'Passo-2027-' + g.id + '.ics'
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
function Goal({ g, toggle, busy, edit }) {
  const next = g.steps.find((s) => !s.done),
    done = count(g.steps)
  const [open, setOpen] = useState((next || g.steps[0]).date.slice(0, 7))
  useEffect(() => {
    if (open && !g.steps.some((s) => s.date.startsWith(open)))
      setOpen((next || g.steps[0]).date.slice(0, 7))
  }, [g])
  return (
    <article className="panel goal">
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
          title: 'Passo 2027',
          text: 'Unisciti al gruppo “' + data.group + '” su Passo. Codice ' + data.code,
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
            Ognuno vede i titoli degli obiettivi e quanti passi hai completato. Solo tu puoi leggere le
            tue annotazioni.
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
    return { name: monthName(prefix + '-01'), n: rows.length, done: count(rows), first: rows[0]?.date }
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
  const [tab, setTab] = useState(startTab),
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
    run(() => change({ ...g, steps: g.steps.map((s, j) => (j === i ? { ...s, done: !s.done } : s)) }))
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
          {tabs.map(([I, t], i) => (
            <button key={i} aria-pressed={i === tab} onClick={() => navigate(i)}>
              <I />
              {t}
            </button>
          ))}
        </nav>
        {preview ? (
          <button className="pill black" onClick={logout}>
            Esci dall’esempio <X />
          </button>
        ) : (
          <div className="line">
            <Icon label="Scarica PDF" disabled={busy} onClick={pdf}>
              <Download />
            </Icon>
            <button className="avatar" onClick={() => setProfile(true)} aria-label="Profilo e accesso">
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
            <Invite {...{ data, preview }} />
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
                  Parti da una cosa che vuoi fare quest’anno. Scegli una data e prepara il tuo piano.
                </p>
                {!preview && (
                  <button className="primary" onClick={add}>
                    Aggiungi obiettivo <Plus />
                  </button>
                )}
              </div>
            )}
            {goals.map((g) => (
              <Goal key={g.id} {...{ g, toggle, busy, edit }} />
            ))}
          </section>
        </div>
      ) : tab === 1 ? (
        <Calendar {...{ goals, toggle, busy, selectedDay }} />
      ) : (
        <Group {...{ data, preview }} />
      )}
      {editing && (
        <Edit goal={editing} save={change} remove={(g) => change(g, true)} close={() => edit(null)} />
      )}
      {profile && (
        <Dialog title="Il tuo profilo" close={() => setProfile(false)}>
          <div className="stack">
            <strong>{nick}</strong>
            <p>
              Per rientrare usa questo nickname, il PIN personale e il codice del gruppo. Conserva il
              PIN, non è previsto il recupero automatico.
            </p>
            <Invite data={data} />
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
    group: 'Amici di sempre',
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
function App() {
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
    if (!data || demo || view !== 'board') return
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
        put(null)
        err('')
      }}
      change={async (g, del) => put(await api('goals/' + g.id, g, del ? 'DELETE' : 'PUT'))}
    />
  )
}
createRoot(document.getElementById('root')).render(<App />)
