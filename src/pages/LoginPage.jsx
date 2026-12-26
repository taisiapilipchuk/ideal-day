
import { useState } from 'react'
import { loginUser } from '../api'
import './LoginPage.css'

import eyeOpen from '../assets/icons/eye-open.svg'
import eyeClose from '../assets/icons/eye-close.svg'

function LoginPage({ onBack, onLogin, onRegister }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(event) {
    event.preventDefault()

    setEmailError('')
    setLoginError('')

    const trimmedEmail = email.trim()
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!trimmedEmail) {
      setEmailError('Введите email')
      return
    }

    if (!emailPattern.test(trimmedEmail)) {
      setEmailError('Введите корректный email')
      return
    }

    if (!password.trim()) {
      setLoginError('Введите пароль')
      return
    }

    try {
      setLoading(true)

      const data = await loginUser(trimmedEmail, password)

      if (!data.access_token) {
        throw new Error('Сервер не вернул токен авторизации')
      }

      localStorage.setItem('access_token', data.access_token)
      await onLogin()
    } catch (error) {
      setLoginError(error.message || 'Не удалось выполнить вход')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Десктопная версия */}
      <main className="login-page login-desktop">
        <button
          className="login-back-button"
          type="button"
          onClick={onBack}
        >
          ← Назад
        </button>

        <div className="login-content">
          <h1 className="login-title">Вход</h1>

          <p className="login-subtitle">
            Войдите, чтобы продолжить планировать свой идеальный день
          </p>

          <form onSubmit={handleLogin} noValidate>
            <div className="login-form">
              <label className="login-label" htmlFor="desktop-email">
                Email
              </label>

              <input
                id="desktop-email"
                className="login-input"
                type="email"
                placeholder="Введите email"
                value={email}
                autoComplete="email"
                onChange={(event) => {
                  setEmail(event.target.value)
                  setEmailError('')
                }}
              />

              {emailError && (
                <p className="login-error">{emailError}</p>
              )}
            </div>

            <div className="login-form">
              <label className="login-label" htmlFor="desktop-password">
                Пароль
              </label>

              <input
                id="desktop-password"
                className="login-input"
                type="password"
                placeholder="Введите пароль"
                value={password}
                autoComplete="current-password"
                onChange={(event) => {
                  setPassword(event.target.value)
                  setLoginError('')
                }}
              />

              {loginError && (
                <p className="login-error">{loginError}</p>
              )}
            </div>

            <button
              className="login-submit-button"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Входим...' : 'Войти'}
            </button>
          </form>

          <button
            className="login-desktop-register"
            type="button"
            onClick={onRegister}
          >
            Впервые здесь? Зарегистрироваться
          </button>
        </div>
      </main>

      {/* Мобильная версия */}
      <main className="auth-page login-mobile">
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
            Твой день.
            <br />
            Твой ритм.
          </h1>

          <p className="auth-subtitle">
            Планируй день в гармонии со своими биоритмами.
          </p>
        </div>

        <form
          id="mobile-login-form"
          className="auth-form"
          onSubmit={handleLogin}
          noValidate
        >
          <div className="auth-field">
            <label className="auth-label" htmlFor="mobile-email">
              Электронная почта
            </label>

            <input
              id="mobile-email"
              className="auth-input"
              type="email"
              placeholder="name@example.com"
              value={email}
              autoComplete="email"
              onChange={(event) => {
                setEmail(event.target.value)
                setEmailError('')
              }}
              aria-invalid={Boolean(emailError)}
            />

            {emailError && (
              <p className="auth-error" role="alert">
                {emailError}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="mobile-password">
              Пароль
            </label>

            <div className="auth-password-wrapper">
              <input
                id="mobile-password"
                className="auth-input"
                type={showPassword ? 'text' : 'password'}
                placeholder="Введите пароль"
                value={password}
                autoComplete="current-password"
                onChange={(event) => {
                  setPassword(event.target.value)
                  setLoginError('')
                }}
                aria-invalid={Boolean(loginError)}
              />

              <button
                className="auth-password-toggle"
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
              >
                <img
                  src={showPassword ? eyeOpen : eyeClose}
                  alt=""
                />
              </button>
            </div>

            {loginError && (
              <p className="auth-error" role="alert">
                {loginError}
              </p>
            )}
          </div>
        </form>

        <div className="auth-action">
          <button
            className="auth-submit-button"
            type="submit"
            form="mobile-login-form"
            disabled={loading}
          >
            {loading ? 'Входим...' : 'Войти'}
          </button>

          <div className="auth-register">
            <div className="auth-register-link">
              <span>Впервые в «Идеальный день»?</span>

              <button
                type="button"
                className="auth-link"
                onClick={onRegister}
              >
                Зарегистрироваться
              </button>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}

export default LoginPage
