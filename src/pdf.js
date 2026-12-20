import { jsPDF } from 'jspdf'
import { count, percent, fmt, byMonth, monthName } from './plan.mjs'
export async function download(data) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  doc.setProperties({ title: 'Vamos 2027 · Piano personale' })
  const ink = '#0b1310',
    muted = '#465d55',
    soft = ['#d4f1e2', '#ffe1cc', '#e7e0fa', '#d6eafa']
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d')
  let y = 0,
    page = 0
  function font(size, bold) {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size)
  }
  function text(str, x, baseline, size = 11, bold = false, color = ink) {
    font(size, bold)
    if (/[^\x20-\xff€’“”‘–—…]/u.test(str)) {
      ctx.font = (bold ? 'bold ' : '') + size + 'px Arial'
      canvas.width = Math.ceil(ctx.measureText(str).width * 3 + 12)
      canvas.height = size * 5
      ctx.scale(3, 3)
      ctx.fillStyle = color
      ctx.font = (bold ? 'bold ' : '') + size + 'px Arial'
      ctx.fillText(str, 1, size * 1.15)
      doc.addImage(
        canvas.toDataURL('image/png'),
        'PNG',
        x,
        baseline - size * 1.15,
        canvas.width / 3,
        canvas.height / 3,
      )
    } else doc.setTextColor(color).text(str, x, baseline)
  }
  function lines(str, width, size, bold = false) {
    font(size, bold)
    ctx.font = (bold ? 'bold ' : '') + size + 'px Arial'
    return str.split(/\r?\n/).flatMap((paragraph) => {
      const out = []
      let line = ''
      for (const word of paragraph.split(/(\s+)/)) {
        if (line && ctx.measureText(line + word).width > width) {
          out.push(line.trimEnd())
          line = ''
        }
        for (const c of word) {
          if (ctx.measureText(line + c).width > width) {
            out.push(line)
            line = ''
          }
          line += c
        }
      }
      return [...out, line]
    })
  }
  function next() {
    if (page) doc.addPage()
    page++
    text('Vamos 2027', 40, 45, 21, true)
    text('IL MIO 2027', 485, 44, 11, true, muted)
    doc.setDrawColor('#d2ded9').line(40, 60, 555, 60).line(40, 792, 555, 792)
    text('Piano personale  /  ' + new Date().toLocaleDateString('it-IT'), 40, 812, 10, false, muted)
    text(String(page), 530, 812, 10, true)
    y = 82
  }
  function room(n) {
    if (y + n > 779) next()
  }
  next()
  const steps = data.goals.flatMap((g) => g.steps),
    total = count(steps)
  const user = lines(data.nick, 470, 24, true),
    team = lines(data.group ? 'Gruppo · ' + data.group : 'Piano personale', 470, 12)
  doc
    .setFillColor(ink)
    .roundedRect(40, y, 515, 74 + user.length * 28 + team.length * 16, 18, 18, 'F')
  y += 34
  for (const l of user) {
    text(l, 60, y, 24, true, '#ffffff')
    y += 28
  }
  for (const l of team) {
    text(l, 60, y - 5, 12, false, '#d7e5df')
    y += 16
  }
  text(
    'Obiettivi ' +
      data.goals.length +
      '   /   Passi completati ' +
      total +
      ' su ' +
      steps.length +
      '   /   ' +
      percent(total, steps.length) +
      '%',
    60,
    y + 10,
    12,
    true,
    '#ffffff',
  )
  y += 70
  for (const g of data.goals) {
    const title = lines(g.title, 510, 19, true)
    room(99 + title.length * 24)
    for (const l of title) {
      text(l, 40, y, 19, true)
      y += 24
    }
    text('Passi completati   ' + count(g.steps) + ' di ' + g.steps.length, 40, y, 11, false, muted)
    y += 20
    for (const list of Object.values(byMonth(g.steps))) {
      const rows = list.map((s) => lines(s.text, 328, 11))
      room(45 + rows[0].length * 15)
      doc
        .setFillColor(soft[Math.floor((Number(list[0].date.slice(5, 7)) - 1) / 3)])
        .roundedRect(40, y, 515, 25, 7, 7, 'F')
      text(monthName(list[0].date) + ' 2027', 52, y + 17, 11, true)
      y += 32
      list.forEach((s, i) => {
        const row = rows[i]
        room(14 + row.length * 15)
        text(fmt(s.date), 52, y + 12, 11, true)
        text(s.done ? 'Fatto' : 'Da fare', 490, y + 12, 10, s.done, muted)
        for (const l of row) {
          text(l, 122, y + 12)
          y += 15
        }
        y += 12
      })
    }
    if (g.note) {
      room(49)
      y += 12
      text('Annotazioni private', 40, y, 12, true)
      y += 19
      for (const l of lines(g.note, 500, 11)) {
        room(17)
        text(l, 40, y, 11, false, muted)
        y += 16
      }
    }
    y += 30
  }
  doc.save('Vamos-2027.pdf')
}
