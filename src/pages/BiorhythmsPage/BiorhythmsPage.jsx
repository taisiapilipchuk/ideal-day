
import { useState } from 'react'

import './BiorhythmsPage.css'
import BottomNavigation from '../../components/BottomNavigation/BottomNavigation.jsx'

const CYCLES = {
  physical: 23,
  emotional: 28,
  intellectual: 33,
}

const CHART = {
  left: 50,
  right: 326,
  top: 70,
  bottom: 182,
}

const WEEKDAYS = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС']

const WEEKDAYS_FULL = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
]

const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

const MONTHS_SHORT = [
  'ЯНВ',
  'ФЕВ',
  'МАР',
  'АПР',
  'МАЙ',
  'ИЮН',
  'ИЮЛ',
  'АВГ',
  'СЕН',
  'ОКТ',
  'НОЯ',
  'ДЕК',
]

const MONTHS_TITLE = [
  'ЯНВАРЬ',
  'ФЕВРАЛЬ',
  'МАРТ',
  'АПРЕЛЬ',
  'МАЙ',
  'ИЮНЬ',
  'ИЮЛЬ',
  'АВГУСТ',
  'СЕНТЯБРЬ',
  'ОКТЯБРЬ',
  'НОЯБРЬ',
  'ДЕКАБРЬ',
]

function getMonday(date) {
  const result = new Date(date)
  result.setHours(12, 0, 0, 0)

  const day = result.getDay()
  const diff = day === 0 ? -6 : 1 - day

  result.setDate(result.getDate() + diff)
  return result
}

function addDays(date, days) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function formatDateRange(start, end) {
  if (
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear()
  ) {
    return `${start.getDate()}–${end.getDate()} ${MONTHS[start.getMonth()]}`
  }

  if (start.getFullYear() !== end.getFullYear()) {
    return `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`
  }

  return `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]}`
}

function formatSelectedDate(date) {
  const weekday = ['ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'][date.getDay()]

  return `${weekday} · ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`
}

function formatMonthTitle(date) {
  return `${MONTHS_TITLE[date.getMonth()]} ${date.getFullYear()}`
}

function formatDayTitle(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const target = new Date(date)
  target.setHours(0, 0, 0, 0)

  if (target.getTime() === today.getTime()) {
    return `Сегодня, ${date.getDate()} ${MONTHS[date.getMonth()]}`
  }

  return `${WEEKDAYS_FULL[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`
}

function getMonthDates(date) {
  const year = date.getFullYear()
  const month = date.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  return [1, 5, 10, 15, 20, 25, 30]
    .filter((day) => day <= daysInMonth)
    .map((day) => new Date(year, month, day, 12))
}

function getDaysBetween(start, end) {
  const a = new Date(start)
  const b = new Date(end)

  a.setHours(0, 0, 0, 0)
  b.setHours(0, 0, 0, 0)

  return Math.round((b - a) / 86400000)
}

function calculateBiorhythm(birthDate, date, cycle) {
  const days = getDaysBetween(birthDate, date)

  return Math.round(
    Math.sin((2 * Math.PI * days) / cycle) * 100
  )
}

function getLevel(value) {
  if (value >= 50) return 'Высокий уровень'
  if (value <= -50) return 'Низкий уровень'
  if (value >= 25) return 'Умеренно высокий уровень'
  if (value <= -25) return 'Умеренно низкий уровень'
  return 'Средний уровень'
}

function getChartY(value) {
  return CHART.bottom - ((value + 100) / 200) * (CHART.bottom - CHART.top)
}

// Координата для недельного графика
function getChartX(index, total = 7) {
  return CHART.left + (index / (total - 1)) * (CHART.right - CHART.left)
}

// Координата для конкретного числа месяца
function getMonthChartX(day, daysInMonth) {
  return (
    CHART.left +
    ((day - 1) / (daysInMonth - 1)) *
      (CHART.right - CHART.left)
  )
}

// Положение значения на шкале от -100 до +100
function getProgressPosition(value) {
  return ((value + 100) / 200) * 100
}

function BiorhythmsPage({
  onOpenHome,
  onOpenProfile,
  birthDate = '2007-05-15',
}) {
  const today = new Date()
  today.setHours(12, 0, 0, 0)

  const [period, setPeriod] = useState('week')
  const [weekStart, setWeekStart] = useState(() => getMonday(today))
  const [monthDate, setMonthDate] = useState(() => new Date(today))
  const [selectedDay, setSelectedDay] = useState(2)
  const [selectedMonthDay, setSelectedMonthDay] = useState(1)
  const [selectedDateDay, setSelectedDateDay] = useState(() => new Date(today))
  const [isDragging, setIsDragging] = useState(false)

  const weekDates = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index)
  )

  const monthDates = getMonthDates(monthDate)

  const chartDates = period === 'month' ? monthDates : weekDates

  const daysInMonth = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth() + 1,
    0
  ).getDate()

  // Выбранная дата
  const selectedDate =
    period === 'day'
      ? selectedDateDay
      : period === 'month'
        ? new Date(
            monthDate.getFullYear(),
            monthDate.getMonth(),
            selectedMonthDay,
            12
          )
        : weekDates[selectedDay]

  const weekEnd = addDays(weekStart, 6)

  const birthDateObject = new Date(`${birthDate}T12:00:00`)

  // Расчёт биоритмов для контрольных дат графика
  const rhythms = {
    physical: chartDates.map((date) =>
      calculateBiorhythm(birthDateObject, date, CYCLES.physical)
    ),

    emotional: chartDates.map((date) =>
      calculateBiorhythm(birthDateObject, date, CYCLES.emotional)
    ),

    intellectual: chartDates.map((date) =>
      calculateBiorhythm(birthDateObject, date, CYCLES.intellectual)
    ),
  }

  // Значения биоритмов выбранного дня
  const selectedValues = {
    physical: calculateBiorhythm(
      birthDateObject,
      selectedDate,
      CYCLES.physical
    ),

    emotional: calculateBiorhythm(
      birthDateObject,
      selectedDate,
      CYCLES.emotional
    ),

    intellectual: calculateBiorhythm(
      birthDateObject,
      selectedDate,
      CYCLES.intellectual
    ),
  }

  // Координата выбранной даты
  const chartX =
    period === 'month'
      ? getMonthChartX(selectedMonthDay, daysInMonth)
      : getChartX(selectedDay, weekDates.length)

  // Плашка не выходит за границы графика
  const labelX = Math.max(45, Math.min(chartX, 295))

  // Координаты линий графика
  const chartLine = (values) =>
    values
      .map((value, index) => {
        const x =
          period === 'month'
            ? getMonthChartX(chartDates[index].getDate(), daysInMonth)
            : getChartX(index, values.length)

        return `${x},${getChartY(value)}`
      })
      .join(' ')

  // Определение даты по координате пальца
  const getDayFromPointer = (event) => {
    const svg = event.currentTarget
    const rect = svg.getBoundingClientRect()

    const svgX = ((event.clientX - rect.left) / rect.width) * 340

    if (period === 'month') {
      const clampedX = Math.max(
        CHART.left,
        Math.min(svgX, CHART.right)
      )

      const day =
        Math.round(
          ((clampedX - CHART.left) /
            (CHART.right - CHART.left)) *
            (daysInMonth - 1)
        ) + 1

      setSelectedMonthDay(day)
      return
    }

    let nearestDay = 0
    let minDistance = Infinity

    for (let i = 0; i < weekDates.length; i++) {
      const distance = Math.abs(
        svgX - getChartX(i, weekDates.length)
      )

      if (distance < minDistance) {
        minDistance = distance
        nearestDay = i
      }
    }

    setSelectedDay(nearestDay)
  }

  // Начало перетаскивания плашки
  const handlePointerDown = (event) => {
    if (
      !event.target.classList.contains(
        'biorhythms-chart-selected-label'
      )
    ) {
      return
    }

    event.preventDefault()

    event.currentTarget.setPointerCapture(event.pointerId)

    setIsDragging(true)
    getDayFromPointer(event)
  }

  // Перемещение плашки
  const handlePointerMove = (event) => {
    if (!isDragging) return

    event.preventDefault()
    getDayFromPointer(event)
  }

  // Завершение перетаскивания
  const handlePointerUp = (event) => {
    if (!isDragging) return

    setIsDragging(false)

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  // Переключение недели
  const shiftWeek = (direction) => {
    setWeekStart((current) => addDays(current, direction * 7))
  }

  // Переключение месяца
  const shiftMonth = (direction) => {
    setMonthDate((current) => {
      const nextDate = new Date(current)
      nextDate.setDate(1)
      nextDate.setMonth(nextDate.getMonth() + direction)
      return nextDate
    })

    setSelectedMonthDay(1)
  }

  // Переключение дня
  const shiftDay = (direction) => {
    setSelectedDateDay((current) => addDays(current, direction))
  }

  // Переключение периода
  const handlePeriodChange = (nextPeriod) => {
    setPeriod(nextPeriod)

    if (nextPeriod === 'day') {
      setSelectedDateDay(new Date(today))
    }

    if (nextPeriod === 'month') {
      setSelectedMonthDay(1)
    }

    if (nextPeriod === 'week') {
      setSelectedDay(2)
    }
  }

  // Выбор даты при нажатии на подпись оси X
  const handleChartDateClick = (date, index) => {
    if (period === 'month') {
      setSelectedMonthDay(date.getDate())
    } else {
      setSelectedDay(index)
    }
  }

  const rhythmCards = [
    {
      id: 'physical',
      title: 'ФИЗИЧЕСКИЙ РИТМ',
      value: selectedValues.physical,
      className: 'physical',
    },
    {
      id: 'emotional',
      title: 'ЭМОЦИОНАЛЬНЫЙ РИТМ',
      value: selectedValues.emotional,
      className: 'emotional',
    },
    {
      id: 'intellectual',
      title: 'ИНТЕЛЛЕКТУАЛЬНЫЙ РИТМ',
      value: selectedValues.intellectual,
      className: 'intellectual',
    },
  ]

  return (
    <>
      <main className="biorhythms-page">

        {/* Заголовок */}
        <header className="biorhythms-header">
          <h1 className="biorhythms-header-title">
            Твои ритмы
          </h1>

          <button
            className="biorhythms-profile-button"
            type="button"
            onClick={onOpenProfile}
          >
            <img
              src="/icons/nav-profile-biorhytms.svg"
              alt="Профиль"
            />
          </button>
        </header>

        {/* Вводный блок */}
        <section className="biorhythms-intro">
          <h2 className="biorhythms-intro-title">
            Биоритмы
          </h2>

          <p className="biorhythms-intro-description">
            Узнай, как меняется твоя энергия
          </p>
        </section>

        {/* Переключение периода */}
        <div className="biorhythms-period-switch">
          {[
            { id: 'day', label: 'День' },
            { id: 'week', label: 'Неделя' },
            { id: 'month', label: 'Месяц' },
          ].map((item) => (
            <button
              key={item.id}
              className={`biorhythms-period-button ${
                period === item.id ? 'is-active' : ''
              }`}
              type="button"
              onClick={() => handlePeriodChange(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Навигация по датам */}
        <div className="biorhythms-date-navigation">

          <button
            className="biorhythms-date-navigation-button"
            type="button"
            aria-label={
              period === 'month'
                ? 'Предыдущий месяц'
                : period === 'day'
                  ? 'Предыдущий день'
                  : 'Предыдущая неделя'
            }
            onClick={() => {
              if (period === 'month') {
                shiftMonth(-1)
              } else if (period === 'day') {
                shiftDay(-1)
              } else {
                shiftWeek(-1)
              }
            }}
          >
            <img src="/icons/arrow-left.svg" alt="" />
          </button>

          <span className="biorhythms-date-navigation-title">
            {period === 'month'
              ? formatMonthTitle(monthDate)
              : period === 'day'
                ? formatDayTitle(selectedDateDay)
                : formatDateRange(weekStart, weekEnd)}
          </span>

          <button
            className="biorhythms-date-navigation-button"
            type="button"
            aria-label={
              period === 'month'
                ? 'Следующий месяц'
                : period === 'day'
                  ? 'Следующий день'
                  : 'Следующая неделя'
            }
            onClick={() => {
              if (period === 'month') {
                shiftMonth(1)
              } else if (period === 'day') {
                shiftDay(1)
              } else {
                shiftWeek(1)
              }
            }}
          >
            <img src="/icons/arrow-right.svg" alt="" />
          </button>

        </div>

        {/* Дневной режим */}
        {period === 'day' ? (
          <section className="biorhythms-day-cards">
            {rhythmCards.map((item) => {
              const progress = getProgressPosition(item.value)

              return (
                <article
                  key={item.id}
                  className={`biorhythms-day-card biorhythms-day-card--${item.className}`}
                >
                  <div className="biorhythms-day-card-header">
                    <div className="biorhythms-day-card-title">
                      <span className="biorhythms-day-card-dot" />
                      <span>{item.title}</span>
                    </div>

                    <span className="biorhythms-day-card-value">
                      {item.value > 0 ? '+' : ''}
                      {item.value}%
                    </span>
                  </div>

                  <p className="biorhythms-day-card-level">
                    {getLevel(item.value)}
                  </p>

                  <div className="biorhythms-day-card-progress">
                    <span
                      className="biorhythms-day-card-progress-fill"
                      style={{
                        left: `${Math.min(50, progress)}%`,
                        width: `${Math.abs(progress - 50)}%`,
                      }}
                    />
                  </div>
                </article>
              )
            })}
          </section>
        ) : (
          <>
            {/* График биоритмов */}
            <section className="biorhythms-chart-section">
              <div className="biorhythms-chart">

                <svg
                  className={`biorhythms-chart-svg ${
                    isDragging ? 'is-dragging' : ''
                  }`}
                  viewBox="0 0 340 320"
                  xmlns="http://www.w3.org/2000/svg"
                  role="img"
                  aria-label="График биоритмов"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                >

                  {/* Заголовки */}
                  <text
                    className="biorhythms-chart-caption"
                    x="14"
                    y="19"
                  >
                    УРОВЕНЬ БИОРИТМОВ
                  </text>

                  <text
                    className="biorhythms-chart-caption"
                    x="326"
                    y="19"
                    textAnchor="end"
                  >
                    -100% / +100%
                  </text>

                  {/* Горизонтальная сетка */}
                  <g className="biorhythms-chart-grid">
                    <line x1="48" y1="70" x2="326" y2="70" />
                    <line x1="48" y1="126" x2="326" y2="126" />
                    <line x1="48" y1="182" x2="326" y2="182" />
                  </g>

                  {/* Подписи уровней */}
                  <g className="biorhythms-chart-y-labels">
                    <text x="0" y="73">+100%</text>
                    <text x="0" y="101">+50%</text>
                    <text x="8" y="129">0%</text>
                    <text x="0" y="157">-50%</text>
                    <text x="0" y="185">-100%</text>
                  </g>

                  {/* Выбранный день */}
                  <g
                    className="biorhythms-chart-selected-day"
                    transform="translate(0 -35)"
                  >
                    <line
                      className="biorhythms-chart-selected-line"
                      x1={chartX}
                      y1="58"
                      x2={chartX}
                      y2="235"
                    />

                    <rect
                      className="biorhythms-chart-selected-label"
                      x={labelX - 41}
                      y="22"
                      width="82"
                      height="24"
                      rx="9"
                    />

                    <text
                      className="biorhythms-chart-selected-text"
                      x={labelX}
                      y="38"
                      textAnchor="middle"
                    >
                      {formatSelectedDate(selectedDate)}
                    </text>

                    <circle
                      className="biorhythms-chart-selected-dot"
                      cx={chartX}
                      cy="58"
                      r="3.5"
                    />
                  </g>

                  {/* Физический биоритм */}
                  <polyline
                    className="biorhythms-chart-line biorhythms-chart-line--physical"
                    points={chartLine(rhythms.physical)}
                  />

                  {/* Эмоциональный биоритм */}
                  <polyline
                    className="biorhythms-chart-line biorhythms-chart-line--emotional"
                    points={chartLine(rhythms.emotional)}
                  />

                  {/* Интеллектуальный биоритм */}
                  <polyline
                    className="biorhythms-chart-line biorhythms-chart-line--intellectual"
                    points={chartLine(rhythms.intellectual)}
                  />

                  {/* Подписи оси X */}
                  <g className="biorhythms-chart-x-labels">
                    {chartDates.map((date, index) => {
                      const isSelected =
                        period === 'month'
                          ? selectedMonthDay === date.getDate()
                          : selectedDay === index

                      const x =
                        period === 'month'
                          ? getMonthChartX(date.getDate(), daysInMonth)
                          : getChartX(index, chartDates.length)

                      return (
                        <text
                          key={date.toISOString()}
                          x={x}
                          y="295"
                          className={
                            isSelected
                              ? 'biorhythms-chart-day is-selected'
                              : 'biorhythms-chart-day'
                          }
                          onClick={() => handleChartDateClick(date, index)}
                        >
                          {period === 'month'
                            ? date.getDate()
                            : WEEKDAYS[index]}
                        </text>
                      )
                    })}
                  </g>

                </svg>

              </div>
            </section>
          </>
        )}

        {/* Показатели биоритмов выбранного дня */}
        {period !== 'day' && (
          <>
            <section className="biorhythms-values">

              <article className="biorhythms-value-card biorhythms-value-card--physical">
                <span className="biorhythms-value-name">
                  Физический
                </span>

                <span className="biorhythms-value-percent">
                  {selectedValues.physical > 0 ? '+' : ''}
                  {selectedValues.physical}%
                </span>

                <span className="biorhythms-value-level">
                  {getLevel(selectedValues.physical)}
                </span>
              </article>

              <article className="biorhythms-value-card biorhythms-value-card--emotional">
                <span className="biorhythms-value-name">
                  Эмоциональный
                </span>

                <span className="biorhythms-value-percent">
                  {selectedValues.emotional > 0 ? '+' : ''}
                  {selectedValues.emotional}%
                </span>

                <span className="biorhythms-value-level">
                  {getLevel(selectedValues.emotional)}
                </span>
              </article>

              <article className="biorhythms-value-card biorhythms-value-card--intellectual">
                <span className="biorhythms-value-name">
                  Интеллектуальный
                </span>

                <span className="biorhythms-value-percent">
                  {selectedValues.intellectual > 0 ? '+' : ''}
                  {selectedValues.intellectual}%
                </span>

                <span className="biorhythms-value-level">
                  {getLevel(selectedValues.intellectual)}
                </span>
              </article>

            </section>

            {/* Информация о циклах */}
            <section className="biorhythms-cycle-info">

              <div className="biorhythms-cycle-item biorhythms-cycle-item--physical">
                <span className="biorhythms-cycle-name">
                  Физический
                </span>

                <span className="biorhythms-cycle-duration">
                  23 дня
                </span>
              </div>

              <div className="biorhythms-cycle-item biorhythms-cycle-item--emotional">
                <span className="biorhythms-cycle-name">
                  Эмоциональный
                </span>

                <span className="biorhythms-cycle-duration">
                  28 дней
                </span>
              </div>

              <div className="biorhythms-cycle-item biorhythms-cycle-item--intellectual">
                <span className="biorhythms-cycle-name">
                  Интеллектуальный
                </span>

                <span className="biorhythms-cycle-duration">
                  33 дня
                </span>
              </div>

            </section>
          </>
        )}

      </main>

      {/* Нижняя навигация */}
      <BottomNavigation
        activeTab="biorhythms"
        onOpenHome={onOpenHome}
        onOpenBiorhythms={() => {}}
        onOpenProfile={onOpenProfile}
      />
    </>
  )
}

export default BiorhythmsPage
