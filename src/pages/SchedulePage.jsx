
import { useCallback, useEffect, useMemo, useState } from 'react'
import './SchedulePage.css'

import {
  getTasks,
  getTaskSchedule,
  updateTask,
} from '../api'

import { getTaskConflicts, todayISO } from '../utils/schedule'

function formatTime(value) {
  return value ? String(value).slice(0, 5) : ''
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${dateString}T00:00:00`))
}

function formatPriority(priority) {
  const value = Number(priority)

  if (value >= 3) return 'Высокий'
  if (value === 2) return 'Средний'

  return 'Низкий'
}

function formatCategory(value) {
  const categories = {
    intellectual: 'Интеллект',
    physical: 'Физика',
    creative: 'Творчество',
    communication: 'Коммуникация',
    routine: 'Рутина',
    rest: 'Отдых',
  }

  return categories[value] || value || 'Рутина'
}

function calculateEndTime(startTime, duration) {
  if (!startTime) return null

  const [hours, minutes] = startTime.split(':').map(Number)
  const total = hours * 60 + minutes + Number(duration)

  if (total > 23 * 60 + 59) return null

  const endHours = Math.floor(total / 60)
  const endMinutes = total % 60

  return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}:00`
}

function timeToMinutes(value) {
  if (!value) return 0

  const [hours, minutes] = value.split(':').map(Number)

  return hours * 60 + minutes
}

function SchedulePage({ onOpenTasks }) {
  const [date, setDate] = useState(todayISO())

  const [tasks, setTasks] = useState([])
  const [schedule, setSchedule] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [updatingTaskId, setUpdatingTaskId] = useState(null)
  const [recalculating, setRecalculating] = useState(false)
  const [timeDrafts, setTimeDrafts] = useState({})

  // Загружаем задачи и расписание с backend.
  const loadData = useCallback(
    async (targetDate = date, silent = false) => {
      if (!silent) {
        setLoading(true)
      }

      setError('')

      try {
        const [taskData, scheduleData] = await Promise.all([
          getTasks(targetDate),
          getTaskSchedule(targetDate),
        ])

        setTasks(Array.isArray(taskData) ? taskData : [])
        setSchedule(scheduleData.schedule || [])
        setTimeDrafts({})

        return true
      } catch (err) {
        setError(
          err.message || 'Не удалось загрузить расписание.',
        )

        return false
      } finally {
        if (!silent) {
          setLoading(false)
        }
      }
    },
    [date],
  )

  useEffect(() => {
    loadData(date)
  }, [date, loadData])

  // Объединяем задачи с результатами серверного планировщика.
  const dayTasks = useMemo(() => {
    const scheduledById = new Map(
      schedule.map((item) => [
        item.task_id,
        item,
      ]),
    )

    return tasks.map((task) => {
      const scheduled = scheduledById.get(task.id)

      const fixedTime = formatTime(task.start_time)
      const calculatedTime = formatTime(scheduled?.start_time)

      const time = fixedTime || calculatedTime
      const duration = Number(task.duration)

      const endTime =
        formatTime(scheduled?.end_time) ||
        formatTime(task.end_time) ||
        (time ? calculateEndTime(time, duration) : '')

      return {
        ...task,

        // Это поле необходимо для getTaskConflicts().
        date: task.due_date,

        type: formatCategory(task.task_type),
        priority: formatPriority(task.priority),
        duration,
        time,
        endTime,
        isFixed: Boolean(task.start_time),
        isCompleted: Boolean(task.is_completed),
        unscheduled: !task.is_completed && !scheduled,
      }
    }).sort((a, b) => {
      if (!a.time) return 1
      if (!b.time) return -1

      return a.time.localeCompare(b.time)
    })
  }, [tasks, schedule])

  // Проверяем пересечения временных интервалов.
  const conflicts = useMemo(
    () => getTaskConflicts(
      dayTasks.filter((task) => !task.isCompleted),
      date,
    ),
    [dayTasks, date],
  )

  // Статистика.
  const completedCount = dayTasks.filter(
    (task) => task.isCompleted,
  ).length

  const unscheduledCount = dayTasks.filter(
    (task) => task.unscheduled,
  ).length

  const scheduledCount =
    dayTasks.length - completedCount - unscheduledCount

  const totalMinutes = dayTasks.reduce(
    (sum, task) => sum + task.duration,
    0,
  )

  const dateLabel = formatDate(date)

  // Переключение даты.
  function moveDate(days) {
    const next = new Date(`${date}T00:00:00`)
    next.setDate(next.getDate() + days)

    const local = new Date(
      next.getTime() - next.getTimezoneOffset() * 60000,
    )

    setDate(local.toISOString().slice(0, 10))
    setNotice('')
  }

  // Сохраняем изменения задачи на сервере.
  async function saveTaskChanges(task, changes, successMessage) {
    setUpdatingTaskId(task.id)
    setError('')
    setNotice('')

    try {
      await updateTask(task.id, changes)

      const loaded = await loadData(date, true)

      if (loaded) {
        setNotice(successMessage)
      }
    } catch (err) {
      setError(
        err.message || 'Не удалось сохранить изменения.',
      )
    } finally {
      setUpdatingTaskId(null)
    }
  }

  // Сохраняем изменение времени начала.
  async function saveTime(task) {
    if (
      !Object.prototype.hasOwnProperty.call(
        timeDrafts,
        task.id,
      )
    ) {
      return
    }

    const value = timeDrafts[task.id]

    if (!value) {
      if (!task.isFixed) {
        setTimeDrafts((previous) => {
          const next = { ...previous }
          delete next[task.id]
          return next
        })
        return
      }

      await saveTaskChanges(
        task,
        {
          start_time: null,
          end_time: null,
        },
        'Время освобождено. Расписание будет пересчитано.',
      )

      return
    }

    if (
      task.isFixed &&
      value === formatTime(task.start_time)
    ) {
      setTimeDrafts((previous) => {
        const next = { ...previous }
        delete next[task.id]
        return next
      })

      return
    }

    const endTime = calculateEndTime(value, task.duration)

    if (!endTime) {
      setError('Некорректная продолжительность задачи.')
      return
    }

    const startMinutes = timeToMinutes(value)
    const endMinutes = timeToMinutes(formatTime(endTime))

    if (
      startMinutes < 9 * 60 ||
      endMinutes > 18 * 60
    ) {
      setError(
        'Задача должна находиться в рабочем интервале 09:00–18:00.',
      )
      return
    }

    const deadline = formatTime(task.deadline_time)

    if (
      deadline &&
      endMinutes > timeToMinutes(deadline)
    ) {
      setError(
        'Время окончания задачи не может быть позже крайнего срока.',
      )
      return
    }

    await saveTaskChanges(
      task,
      {
        start_time: `${value}:00`,
        end_time: endTime,
      },
      'Время задачи сохранено.',
    )
  }

  // Включаем или отключаем закрепление времени.
  async function toggleFixed(task, fixed) {
    setTimeDrafts({})

    if (!fixed) {
      await saveTaskChanges(
        task,
        {
          start_time: null,
          end_time: null,
        },
        'Закрепление снято. Задача вернулась в автоматическое расписание.',
      )

      return
    }

    const time =
      timeDrafts[task.id] ||
      task.time ||
      '09:00'

    const endTime = calculateEndTime(time, task.duration)

    if (!endTime) {
      setError('Некорректная продолжительность задачи.')
      return
    }

    const startMinutes = timeToMinutes(time)
    const endMinutes = timeToMinutes(formatTime(endTime))

    if (
      startMinutes < 9 * 60 ||
      endMinutes > 18 * 60
    ) {
      setError(
        'Закреплённая задача должна находиться в интервале 09:00–18:00.',
      )
      return
    }

    const deadline = formatTime(task.deadline_time)

    if (
      deadline &&
      endMinutes > timeToMinutes(deadline)
    ) {
      setError(
        'Время окончания задачи не может быть позже крайнего срока.',
      )
      return
    }

    await saveTaskChanges(
      task,
      {
        start_time: `${time}:00`,
        end_time: endTime,
      },
      'Время задачи закреплено.',
    )
  }

  // Отмечаем выполнение задачи.
  async function toggleStatus(task) {
    if (updatingTaskId !== null) return

    await saveTaskChanges(
      task,
      {
        is_completed: !task.isCompleted,
      },
      task.isCompleted
        ? 'Задача возвращена в план.'
        : 'Задача отмечена выполненной.',
    )
  }

  // Повторно запрашиваем серверное расписание.
  async function recalculate() {
    setRecalculating(true)
    setNotice('')
    setError('')

    try {
      const loaded = await loadData(date, true)

      if (loaded) {
        setNotice('Расписание обновлено по данным сервера.')
      }
    } finally {
      setRecalculating(false)
    }
  }

  const isBusy =
    updatingTaskId !== null || recalculating

  return (
    <main className="schedule-page">
      <div className="schedule-content">

        <header className="schedule-header">
          <div>
            <p className="schedule-eyebrow">
              ПЛАНИРОВАНИЕ ДНЯ
            </p>

            <h1>Расписание</h1>

            <p>
              Порядок задач, временные интервалы и корректировка плана.
            </p>
          </div>

          <button
            type="button"
            className="schedule-add-button"
            onClick={onOpenTasks}
          >
            ＋ Управление задачами
          </button>
        </header>

        <section className="schedule-date-panel">
          <button
            type="button"
            onClick={() => moveDate(-1)}
            aria-label="Предыдущий день"
          >
            ‹
          </button>

          <label>
            <span>{dateLabel}</span>

            <input
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                setNotice('')
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => moveDate(1)}
            aria-label="Следующий день"
          >
            ›
          </button>
        </section>

        <section className="schedule-summary">
          <article>
            <span>Задач запланировано</span>
            <strong>{scheduledCount}</strong>
          </article>

          <article>
            <span>Выполнено</span>
            <strong className="schedule-green">
              {completedCount}
            </strong>
          </article>

          <article>
            <span>Общая длительность</span>
            <strong>
              {Math.floor(totalMinutes / 60)} ч {totalMinutes % 60} мин
            </strong>
          </article>

          <article>
            <span>Без времени</span>

            <strong
              className={
                unscheduledCount
                  ? 'schedule-warning'
                  : ''
              }
            >
              {unscheduledCount}
            </strong>
          </article>
        </section>

        <section
          className="schedule-timeline-panel"
          aria-busy={loading || isBusy}
        >
          <div className="schedule-section-heading">
            <div>
              <p className="schedule-eyebrow">
                ВРЕМЕННАЯ ШКАЛА
              </p>

              <h2>План дня</h2>
            </div>

            <button
              type="button"
              onClick={recalculate}
              disabled={loading || isBusy}
            >
              {recalculating
                ? 'Обновляем...'
                : '↻ Пересчитать расписание'}
            </button>
          </div>

          {error && (
            <div
              className="schedule-alert is-error"
              role="alert"
              aria-live="assertive"
            >
              <strong>Не удалось выполнить операцию.</strong>
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div
              className="schedule-notice"
              role="status"
              aria-live="polite"
            >
              {notice}
            </div>
          )}

          {conflicts.size > 0 && (
            <div
              className="schedule-alert"
              role="alert"
              aria-live="assertive"
            >
              <strong>
                Обнаружены пересечения по времени.
              </strong>

              <span>
                Измени время одной из закреплённых задач или сними
                закрепление, затем пересчитай расписание.
              </span>
            </div>
          )}

          {unscheduledCount > 0 && !loading && (
            <div
              className="schedule-alert is-warning"
              role="status"
              aria-live="polite"
            >
              <strong>
                {unscheduledCount === 1
                  ? 'Одна задача не размещена.'
                  : `Не размещено задач: ${unscheduledCount}.`}
              </strong>

              <span>
                Для этих задач не нашлось свободного временного
                интервала. Измени длительность, срок или время.
              </span>
            </div>
          )}

          {loading ? (
            <div className="schedule-empty">
              <strong>Загрузка расписания...</strong>
            </div>
          ) : dayTasks.length === 0 ? (
            <div className="schedule-empty">
              <strong>На этот день задач нет</strong>

              <p>
                Добавь задачи, чтобы сформировать расписание.
              </p>

              <button
                type="button"
                onClick={onOpenTasks}
              >
                Перейти к задачам
              </button>
            </div>
          ) : (
            <div className="schedule-timeline">
              {dayTasks.map((task) => {
                const isConflict = conflicts.has(task.id)
                const busy = updatingTaskId === task.id

                return (
                  <article
                    className={[
                      'schedule-event',
                      task.isCompleted ? 'is-completed' : '',
                      isConflict ? 'has-conflict' : '',
                      task.unscheduled ? 'is-unscheduled' : '',
                    ].filter(Boolean).join(' ')}
                    key={task.id}
                  >
                    <div className="schedule-event-time">
                      <strong>
                        {task.time || '—:—'}
                      </strong>

                      <span>
                        {task.endTime || 'Время не назначено'}
                      </span>

                      <i />
                    </div>

                    <div className="schedule-event-card">
                      <div className="schedule-event-top">
                        <span className="schedule-category">
                          {task.type}
                        </span>

                        <span
                          className={`schedule-status ${
                            task.isCompleted
                              ? 'status-completed'
                              : 'status-planned'
                          }`}
                        >
                          {task.isCompleted
                            ? 'Выполнено'
                            : task.unscheduled
                              ? 'Не размещена'
                              : task.isFixed
                                ? 'Время закреплено'
                                : 'Запланировано'}
                        </span>
                      </div>

                      <h3>{task.title}</h3>

                      {task.description && (
                        <p>{task.description}</p>
                      )}

                      <div className="schedule-event-bottom">
                        <span>
                          {task.duration} минут · {task.priority} приоритет
                        </span>

                        {isConflict && (
                          <strong className="schedule-conflict-label">
                            Конфликт времени
                          </strong>
                        )}
                      </div>

                      <div className="schedule-event-controls">
                        <label>
                          <span>Начало</span>

                          <input
                            type="time"
                            value={
                              timeDrafts[task.id] ??
                              task.time ??
                              ''
                            }
                            disabled={task.isCompleted || busy}
                            onChange={(event) => {
                              const value = event.target.value

                              setTimeDrafts((previous) => ({
                                ...previous,
                                [task.id]: value,
                              }))
                            }}
                            onBlur={() => saveTime(task)}
                          />
                        </label>

                        <label className="schedule-fixed-toggle">
                          <input
                            type="checkbox"
                            checked={task.isFixed}
                            disabled={task.isCompleted || busy}
                            onChange={(event) =>
                              toggleFixed(task, event.target.checked)
                            }
                          />

                          <span>Закрепить время</span>
                        </label>

                        <button
                          type="button"
                          className="schedule-complete-button"
                          disabled={busy}
                          onClick={() => toggleStatus(task)}
                        >
                          {busy
                            ? 'Сохраняем...'
                            : task.isCompleted
                              ? 'Вернуть в план'
                              : 'Выполнено'}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="schedule-rules">
          <strong>Как работает планировщик</strong>

          <p>
            Серверный планировщик использует рабочий интервал
            с 09:00 до 18:00. Сначала учитываются задачи с закреплённым
            временем, затем остальные задачи распределяются по свободным
            промежуткам с учётом крайнего срока, приоритета и ID задачи.
            Выполненные задачи не размещаются повторно. Если свободного
            времени не хватает, задача остаётся без назначенного интервала.
          </p>
        </section>
      </div>
    </main>
  )
}

export default SchedulePage
