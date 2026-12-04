
import { useEffect, useMemo, useState } from 'react'

const statuses = ['Новая', 'В работе', 'Выполнена']

const formatCreatedAt = (value) => {
  if (!value) return '—'
  const datePart = value.split(' ')[0]
  const [year, month, day] = datePart.split('-')
  return year && month && day ? `${day}.${month}.${year}` : value
}

const statusStyles = {
  'Новая': 'bg-blue-100 text-blue-700',
  'В работе': 'bg-amber-100 text-amber-700',
  'Выполнена': 'bg-emerald-100 text-emerald-700',
}

function BrandMark({ size = 'h-14 w-14' }) {
  return (
    <div className={`flex ${size} items-center justify-center rounded-2xl bg-blue-600 shadow-sm`}>
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
        <path d="M8 10H32L12 30H32" fill="none" stroke="white" strokeWidth="5" strokeLinecap="square" strokeLinejoin="miter" />
      </svg>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState(() => {
  const savedUser = localStorage.getItem('user')
  return savedUser ? JSON.parse(savedUser) : null
})
  const [role, setRole] = useState(() => {
  return localStorage.getItem('role') || 'Сотрудник'
})
  const [tickets, setTickets] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('Все')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', author: '' })
  useEffect(() => {
  fetch('http://localhost:3001/api/tickets')
    .then((response) => response.json())
    .then((data) => setTickets(data))
    .catch((error) => console.error('Ошибка загрузки заявок:', error))
}, [])

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const matchesSearch =
        ticket.title.toLowerCase().includes(search.toLowerCase()) ||
        ticket.author.toLowerCase().includes(search.toLowerCase())

      const matchesFilter = filter === 'Все' || ticket.status === filter

      return matchesSearch && matchesFilter
    })
  }, [tickets, search, filter])

  const openNewTicket = () => {
    setEditing(null)
    setForm({ title: '', description: '', author: user || '' })
    setModal(true)
  }

  const openEditTicket = (ticket) => {
    setEditing(ticket.id)
    setForm({
      title: ticket.title,
      description: ticket.description || '',
      author: ticket.author,
    })
    setModal(true)
  }

  
const saveTicket = async (event) => {
  event.preventDefault()

  if (!form.title.trim() || !form.author.trim()) return

  try {
    if (editing) {
      const response = await fetch(`http://localhost:3001/api/tickets/${editing}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          author: form.author,
        }),
      })

      if (!response.ok) {
        throw new Error('Не удалось изменить заявку')
      }

      const updatedTicket = await response.json()

      setTickets((current) =>
        current.map((ticket) =>
          ticket.id === editing ? updatedTicket : ticket
        )
      )
    } else {
      const response = await fetch('http://localhost:3001/api/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          author: form.author,
        }),
      })

      if (!response.ok) {
        throw new Error('Не удалось сохранить заявку')
      }

      const newTicket = await response.json()

      setTickets((current) => [newTicket, ...current])
    }

    setModal(false)
    setEditing(null)
    setForm({ title: '', description: '', author: '' })
  } catch (error) {
    alert('Ошибка сохранения заявки. Проверьте работу сервера.')
    console.error(error)
  }
}


  
const deleteTicket = async (id) => {
  if (!window.confirm('Удалить эту заявку?')) return

  try {
    const response = await fetch(`http://localhost:3001/api/tickets/${id}`, {
      method: 'DELETE',
    })

    if (!response.ok) {
      throw new Error('Не удалось удалить заявку')
    }

    setTickets((current) => current.filter((ticket) => ticket.id !== id))
  } catch (error) {
    alert('Ошибка удаления. Проверьте работу сервера.')
    console.error(error)
  }
}


  
const changeStatus = async (id, status) => {
  try {
    const response = await fetch(`http://localhost:3001/api/tickets/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ status }),
    })

    if (!response.ok) {
      throw new Error('Не удалось изменить статус')
    }

    const updatedTicket = await response.json()

    setTickets((current) =>
      current.map((ticket) =>
        ticket.id === id ? updatedTicket : ticket
      )
    )
  } catch (error) {
    alert('Ошибка изменения статуса. Проверьте работу сервера.')
    console.error(error)
  }
}


  const logout = () => {
    localStorage.removeItem('user')
    localStorage.removeItem('role')
    setUser(null)
    setSearch('')
    setFilter('Все')
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex justify-center">
              <BrandMark />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">Управление заявками</h1>
            <p className="mt-2 text-sm text-slate-500">Войдите в рабочую систему</p>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (user?.trim()) return
              const name = event.currentTarget.elements.username.value.trim()
              if (name) {
  localStorage.setItem('user', JSON.stringify(name))
  localStorage.setItem('role', role)
  setUser(name)
}
            }}
            className="space-y-5"
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Ваше имя
              </label>
              <input
                name="username"
                required
                placeholder="Например, Иван Иванов"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Роль пользователя
              </label>
              <select
                value={role}
                onChange={(event) => setRole(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
              >
                <option>Сотрудник</option>
                <option>Администратор</option>
              </select>
            </div>

            <button className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700">
              Войти в систему
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Учебная система учёта и обработки заявок
          </p>
        </div>
      </div>
    )
  }

  const total = tickets.length
  const newCount = tickets.filter((ticket) => ticket.status === 'Новая').length
  const progressCount = tickets.filter((ticket) => ticket.status === 'В работе').length
  const completedCount = tickets.filter((ticket) => ticket.status === 'Выполнена').length

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-slate-900 text-white md:flex">
        <div className="flex items-center gap-3 border-b border-slate-700 px-6 py-6">
          <BrandMark size="h-10 w-10" />
          <div>
            <h1 className="font-bold">Заявки</h1>
            <p className="text-xs text-slate-400">Рабочая система</p>
          </div>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-6">
          <div className="rounded-lg bg-blue-600 px-4 py-3 font-medium">
            <span className="mr-3">▦</span> Панель управления
          </div>
          <div className="rounded-lg px-4 py-3 text-slate-300">
            <span className="mr-3">☰</span> Все заявки
          </div>
        </nav>

        <div className="border-t border-slate-700 p-5">
          <p className="text-sm font-medium">{user}</p>
          <p className="mt-1 text-xs text-slate-400">{role}</p>
          <button onClick={logout} className="mt-4 text-sm text-slate-300 hover:text-white">
            Выйти из системы ↗
          </button>
        </div>
      </aside>

      <main className="md:ml-64">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5 md:px-8">
          <div>
            <h2 className="text-xl font-bold">Панель управления</h2>
            <p className="mt-1 text-sm text-slate-500">Обзор заявок организации</p>
          </div>
          <div className="text-sm text-slate-500">
            {user} · {role}
          </div>
        </header>

        <div className="p-6 md:p-8">
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-2xl font-bold">Добро пожаловать!</h3>
              <p className="mt-1 text-sm text-slate-500">
                Здесь вы можете управлять рабочими заявками.
              </p>
            </div>
            <button
              onClick={openNewTicket}
              className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white shadow-sm transition hover:bg-blue-700"
            >
              + Создать заявку
            </button>
          </div>

          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Всего заявок', value: total, icon: '▦', color: 'text-blue-600' },
              { label: 'Новые', value: newCount, icon: '✉', color: 'text-sky-600' },
              { label: 'В работе', value: progressCount, icon: '◷', color: 'text-amber-600' },
              { label: 'Выполнено', value: completedCount, icon: '✓', color: 'text-emerald-600' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{item.label}</p>
                  <span className={`text-2xl ${item.color}`}>{item.icon}</span>
                </div>
                <p className="mt-3 text-3xl font-bold">{item.value}</p>
              </div>
            ))}
          </div>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 p-5">
              <div>
                <h3 className="font-bold">Список заявок</h3>
                <p className="mt-1 text-sm text-slate-500">Управление обращениями сотрудников</p>
              </div>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Поиск по названию или автору..."
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-blue-500 sm:max-w-xs"
              />
            </div>

            <div className="flex flex-wrap gap-2 px-5 py-4">
              {['Все', ...statuses].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    filter === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Заявка</th>
                    <th className="px-5 py-4 font-semibold">Автор</th>
                    <th className="px-5 py-4 font-semibold">Дата</th>
                    <th className="px-5 py-4 font-semibold">Статус</th>
                    <th className="px-5 py-4 font-semibold">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTickets.map((ticket) => (
                    <tr key={ticket.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">{ticket.title}</p>
                        <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                          {ticket.description || ''}
                        </p>
                      </td>
                      <td className="px-5 py-4">{ticket.author}</td>
                      <td className="px-5 py-4 text-slate-500">{formatCreatedAt(ticket.createdAt || ticket.date)}</td>
                      <td className="px-5 py-4">
                        <select
                          value={ticket.status}
                          onChange={(event) => changeStatus(ticket.id, event.target.value)}
                          className={`rounded-full border-0 px-3 py-1.5 text-xs font-semibold outline-none ${statusStyles[ticket.status]}`}
                        >
                          {statuses.map((status) => (
                            <option key={status}>{status}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex gap-3">
                          <button
                            onClick={() => openEditTicket(ticket)}
                            className="font-medium text-blue-600 hover:text-blue-800"
                          >
                            Изменить
                          </button>
                          {role === 'Администратор' && (
                            <button
                              onClick={() => deleteTicket(ticket.id)}
                              className="font-medium text-red-500 hover:text-red-700"
                            >
                              Удалить
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredTickets.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-5 py-12 text-center text-slate-400">
                        Заявки не найдены
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <p className="mt-5 text-xs text-slate-400">
            Учебный проект · Система управления заявками
          </p>
        </div>
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {editing ? 'Редактировать заявку' : 'Новая заявка'}
              </h3>
              <button onClick={() => setModal(false)} className="text-2xl text-slate-400 hover:text-slate-700">
                ×
              </button>
            </div>

            <form onSubmit={saveTicket} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">Название заявки</label>
                <input
                  required
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder="Введите название"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Описание</label>
                <textarea
                  rows="4"
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Опишите проблему или задачу"
                  className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Автор заявки</label>
                <input
                  required
                  value={form.author}
                  onChange={(event) => setForm({ ...form, author: event.target.value })}
                  placeholder="Имя сотрудника"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
                >
                  Отмена
                </button>
                <button className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                  Сохранить
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
