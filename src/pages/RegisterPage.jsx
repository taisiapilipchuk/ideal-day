
import { useState } from 'react'
import './RegisterPage.css'

import eyeOpen from '../assets/icons/eye-open.svg'
import eyeClose from '../assets/icons/eye-close.svg'

function RegisterPage({ onBack, onLogin, onRegister }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [error, setError] = useState('')

  const hasLetter = /[a-zа-яё]/i.test(password)
  const hasNumber = /\d/.test(password)
  const hasSpecial = /[^a-zа-яё0-9]/i.test(password)

  let passwordStrength = 0

  if (password.length > 0) passwordStrength = 1
  if (password.length >= 8) passwordStrength = 2

  if (password.length >= 8 && hasLetter && hasNumber) {
    passwordStrength = 3
  }

  if (
    password.length >= 8 &&
    hasLetter &&
    hasNumber &&
    hasSpecial
  ) {
    passwordStrength = 4
  }

  const strengthLabels = [
    '',
    'Очень слабый',
    'Слабый',
    'Средний',
    'Надёжный',
  ]

  function handleRegister(event) {
    event.preventDefault()
    setError('')

    const trimmedUsername = username.trim()
    const trimmedEmail = email.trim()
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!trimmedUsername || !trimmedEmail || !password || !confirmPassword) {
      setError('Заполните все поля')
      return
    }

    if (!emailPattern.test(trimmedEmail)) {
      setError('Введите корректный email')
      return
    }

    if (password.length < 8) {
      setError('Пароль должен содержать минимум 8 символов')
      return
    }

    if (password !== confirmPassword) {
      setError('Пароли не совпадают')
      return
    }

    onRegister({
      username: trimmedUsername,
      email: trimmedEmail,
      password,
    })
  }

  return (
    <main className="auth-page register-mobile">
      <button
        className="auth-back-button"
        type="button"
        onClick={onBack}
      >
        ← Назад
      </button>

      <div className="auth-intro">
        <span className="auth-logo">идеальный день</span>

        <h1 className="auth-title">
          Начни жить <br /> в своём ритме
        </h1>

        <p className="auth-subtitle">
          Планируй день в гармонии со своими биоритмами
        </p>
      </div>

      <form
        id="mobile-register-form"
        className="auth-form register-mobile-form"
        onSubmit={handleRegister}
        noValidate
      >
        <div className="auth-field">
          <label className="auth-label" htmlFor="mobile-register-name">
            Как тебя зовут?
          </label>

          <input
            id="mobile-register-name"
            className="auth-input"
            type="text"
            placeholder="Твоё имя"
            value={username}
            autoComplete="name"
            onChange={(event) => {
              setUsername(event.target.value)
              setError('')
            }}
          />
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="mobile-register-email">
            Электронная почта
          </label>

          <input
            id="mobile-register-email"
            className="auth-input"
            type="email"
            placeholder="name@example.com"
            value={email}
            autoComplete="email"
            onChange={(event) => {
              setEmail(event.target.value)
              setError('')
            }}
          />
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="mobile-register-password">
            Пароль
          </label>

          <div className="auth-password-wrapper">
            <input
              id="mobile-register-password"
              className="auth-input"
              type={showPassword ? 'text' : 'password'}
              placeholder="Придумай пароль"
              value={password}
              autoComplete="new-password"
              onChange={(event) => {
                setPassword(event.target.value)
                setError('')
              }}
            />

            <button
              className="auth-password-toggle"
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
            >
              <img src={showPassword ? eyeOpen : eyeClose} alt="" />
            </button>
          </div>

          <p className="auth-hint">Минимум 8 символов</p>

          {password.length > 0 && (
            <div className={`auth-password-strength strength-${passwordStrength}`}>
              <div className="auth-password-strength-info">
                <span className="auth-password-strength-title">
                  Надёжность пароля
                </span>

                <span className="strength-label">
                  {strengthLabels[passwordStrength]}
                </span>
              </div>

              <div className="auth-password-strength-bars">
                {[1, 2, 3, 4].map((level) => (
                  <span
                    key={level}
                    className={
                      level <= passwordStrength
                        ? 'strength-bar active'
                        : 'strength-bar'
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="auth-field">
          <label className="auth-label" htmlFor="mobile-register-confirm">
            Повтори пароль
          </label>

          <div className="auth-password-wrapper">
            <input
              id="mobile-register-confirm"
              className="auth-input"
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Повтори пароль"
              value={confirmPassword}
              autoComplete="new-password"
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                setError('')
              }}
            />

            <button
              className="auth-password-toggle"
              type="button"
              onClick={() => setShowConfirmPassword((previous) => !previous)}
              aria-label={
                showConfirmPassword ? 'Скрыть пароль' : 'Показать пароль'
              }
            >
              <img
                src={showConfirmPassword ? eyeOpen : eyeClose}
                alt=""
              />
            </button>
          </div>
        </div>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <div className="auth-action">
        <button
          className="auth-submit-button"
          type="submit"
          form="mobile-register-form"
        >
          Создать аккаунт
        </button>

        <div className="auth-register">
          <div className="auth-register-link">
            <span>Уже есть аккаунт?</span>

            <button
              type="button"
              className="auth-link"
              onClick={onLogin}
            >
              Войти
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}

export default RegisterPage
