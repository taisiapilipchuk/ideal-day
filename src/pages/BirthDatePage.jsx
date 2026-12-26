
import { useState } from 'react'
import './BirthDatePage.css'

function BirthDatePage({ onForward, onBack }) {
  const [birthDate, setBirthDate] = useState('')
  const [birthDateError, setBirthDateError] = useState('')

  const today = new Date()
  const maxDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  function handleForward(event) {
    event.preventDefault()
    setBirthDateError('')

    if (!birthDate) {
      setBirthDateError('Введите дату рождения')
      return
    }

    if (birthDate > maxDate) {
      setBirthDateError('Дата рождения не может быть в будущем')
      return
    }

    onForward(birthDate)
  }

  return (
    <main className="birth-date-page">
      <header className="birth-date-header">
        <div className="birth-date-top">
          {onBack && (
            <button
              className="birth-date-back-button"
              type="button"
              onClick={onBack}
            >
              ← Назад
            </button>
          )}

          <span className="birth-date-step">
            ПЕРСОНАЛЬНЫЕ ДАННЫЕ
          </span>
        </div>

        <div className="birth-date-heading">
          <h1 className="birth-date-title">
            Когда ты родился?
          </h1>

          <p className="birth-date-description">
            Укажи дату рождения, чтобы мы могли рассчитать твои биоритмы.
          </p>
        </div>
      </header>

      <form
        className="birth-date-content"
        onSubmit={handleForward}
        noValidate
      >
        <div className="birth-date-fields">
          <label
            className="birth-date-label"
            htmlFor="birth-date"
          >
            Дата рождения
          </label>

          <div className="birth-date-input-wrapper">
            <input
              className="birth-date-input"
              id="birth-date"
              type="date"
              value={birthDate}
              max={maxDate}
              onChange={(event) => {
                setBirthDate(event.target.value)
                setBirthDateError('')
              }}
              aria-invalid={Boolean(birthDateError)}
            />

            <span className="birth-date-icon" aria-hidden="true" />
          </div>

          <p className="birth-date-note">
            Мы используем дату только для расчёта твоих биоритмов.
          </p>

          {birthDateError && (
            <p className="birth-date-error" role="alert">
              {birthDateError}
            </p>
          )}
        </div>

        <button
          className="birth-date-button"
          type="submit"
        >
          Продолжить
        </button>
      </form>
    </main>
  )
}

export default BirthDatePage
