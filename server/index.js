
const express = require('express')
const cors = require('cors')
const Database = require('better-sqlite3')

const app = express()
const db = new Database('requests.db')

app.use(cors())
app.use(express.json())

db.exec(`
  CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Новая',
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`)

app.get('/api/tickets', (req, res) => {
  const tickets = db.prepare('SELECT * FROM tickets ORDER BY id DESC').all()
  res.json(tickets)
})

app.post('/api/tickets', (req, res) => {
  const { title, author } = req.body

  if (!title?.trim() || !author?.trim()) {
    return res.status(400).json({ error: 'Заполните все поля' })
  }

  const result = db.prepare(
    'INSERT INTO tickets (title, author) VALUES (?, ?)'
  ).run(title.trim(), author.trim())

  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(result.lastInsertRowid)
  res.status(201).json(ticket)
})

app.patch('/api/tickets/:id', (req, res) => {
  const { status } = req.body
  const allowedStatuses = ['Новая', 'В работе', 'Завершена', 'Выполнена']

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Некорректный статус' })
  }

  const result = db.prepare(
    'UPDATE tickets SET status = ? WHERE id = ?'
  ).run(status, req.params.id)

  if (!result.changes) {
    return res.status(404).json({ error: 'Заявка не найдена' })
  }

  res.json(db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id))
})
app.put('/api/tickets/:id', (req, res) => {
  const { title, author } = req.body

  if (!title?.trim() || !author?.trim()) {
    return res.status(400).json({ error: 'Заполните все поля' })
  }

  const result = db.prepare(
    'UPDATE tickets SET title = ?, author = ? WHERE id = ?'
  ).run(title.trim(), author.trim(), req.params.id)

  if (!result.changes) {
    return res.status(404).json({ error: 'Заявка не найдена' })
  }

  res.json(db.prepare('SELECT * FROM tickets WHERE id = ?').get(req.params.id))
})
app.delete('/api/tickets/:id', (req, res) => {
  const result = db.prepare('DELETE FROM tickets WHERE id = ?').run(req.params.id)

  if (!result.changes) {
    return res.status(404).json({ error: 'Заявка не найдена' })
  }

  res.json({ success: true })
})

app.listen(3001, () => {
  console.log('Сервер запущен: http://localhost:3001')
})
