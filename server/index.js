const express = require('express')
const cors = require('cors')
const path = require('path')
const Database = require('better-sqlite3')

const app = express()
const db = new Database(path.join(__dirname, 'requests.db'))

app.use(cors())
app.use(express.json({ limit: '100kb' }))

db.exec(`
  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    author TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Новая',
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`)

// Миграция для ранее созданной базы данных: сохраняет существующие заявки.
const ticketColumns = db.pragma('table_info(tickets)').map((column) => column.name)
if (!ticketColumns.includes('description')) {
  db.exec("ALTER TABLE tickets ADD COLUMN description TEXT NOT NULL DEFAULT ''")
}

const allowedStatuses = ['Новая', 'В работе', 'Выполнена']

function parseTicketId(value) {
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function readTicketFields(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    body = {}
  }

  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const author = typeof body.author === 'string' ? body.author.trim() : ''

  if (!title || !author) {
    return { error: 'Название заявки и автор обязательны' }
  }
  if (title.length > 200 || author.length > 100 || description.length > 2000) {
    return { error: 'Превышена допустимая длина одного из полей' }
  }

  return { title, description, author }
}

app.get('/api/tickets', (req, res) => {
  const tickets = db.prepare('SELECT * FROM tickets ORDER BY id DESC').all()
  res.json(tickets)
})

app.post('/api/tickets', (req, res) => {
  const fields = readTicketFields(req.body)
  if (fields.error) {
    return res.status(400).json({ error: fields.error })
  }

  const result = db.prepare(
    'INSERT INTO tickets (title, description, author) VALUES (?, ?, ?)'
  ).run(fields.title, fields.description, fields.author)

  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(result.lastInsertRowid)
  res.status(201).json(ticket)
})

app.put('/api/tickets/:id', (req, res) => {
  const id = parseTicketId(req.params.id)
  if (!id) {
    return res.status(400).json({ error: 'Некорректный идентификатор заявки' })
  }

  const fields = readTicketFields(req.body)
  if (fields.error) {
    return res.status(400).json({ error: fields.error })
  }

  const result = db.prepare(
    'UPDATE tickets SET title = ?, description = ?, author = ? WHERE id = ?'
  ).run(fields.title, fields.description, fields.author, id)

  if (!result.changes) {
    return res.status(404).json({ error: 'Заявка не найдена' })
  }

  res.json(db.prepare('SELECT * FROM tickets WHERE id = ?').get(id))
})

app.patch('/api/tickets/:id', (req, res) => {
  const id = parseTicketId(req.params.id)
  if (!id) {
    return res.status(400).json({ error: 'Некорректный идентификатор заявки' })
  }

  const status = req.body?.status
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Некорректный статус' })
  }

  const result = db.prepare(
    'UPDATE tickets SET status = ? WHERE id = ?'
  ).run(status, id)

  if (!result.changes) {
    return res.status(404).json({ error: 'Заявка не найдена' })
  }

  res.json(db.prepare('SELECT * FROM tickets WHERE id = ?').get(id))
})

app.delete('/api/tickets/:id', (req, res) => {
  const id = parseTicketId(req.params.id)
  if (!id) {
    return res.status(400).json({ error: 'Некорректный идентификатор заявки' })
  }

  const result = db.prepare('DELETE FROM tickets WHERE id = ?').run(id)
  if (!result.changes) {
    return res.status(404).json({ error: 'Заявка не найдена' })
  }

  res.json({ success: true })
})

app.listen(3001, () => {
  console.log('Сервер запущен: http://localhost:3001')
})
