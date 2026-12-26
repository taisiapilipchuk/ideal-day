
import { useEffect, useState } from 'react'
import { getSettings, updateSettings } from '../api'
import './SettingsPage.css'

const DEFAULT_SETTINGS = {
  notifications_enabled: false,
  task_reminders_enabled: false,
  recommendation_notifications_enabled: false,
  reminder_minutes_before: 15,
}

const DEFAULT_APPEARANCE = {
  compactMode: false,
  reduceMotion: false,
}

function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}) {
  return (
    <div className="settings-toggle-row">
      <span className="settings-toggle-copy">
        <strong>{label}</strong>
        {description && <small>{description}</small>}
      </span>

      <button
        type="button"
        className={`settings-switch ${checked ? 'is-on' : ''}`}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  )
}

function SettingsPage({
  installPrompt,
  onInstallPromptClear,
  onOpenProfile,
}) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [appearance, setAppearance] = useState(DEFAULT_APPEARANCE)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [permission, setPermission] = useState(
    typeof Notification === 'undefined'
      ? 'unsupported'
      : Notification.permission,
  )

  const [installed, setInstalled] = useState(false)
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  const [serviceWorkerStatus, setServiceWorkerStatus] = useState(
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? 'checking'
      : 'unsupported',
  )

  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('info')

  const [offlineBusy, setOfflineBusy] = useState(false)
  const [notificationBusy, setNotificationBusy] = useState(false)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await getSettings()

        setSettings({
          ...DEFAULT_SETTINGS,
          ...data,
        })
      } catch (error) {
        setNotice(`Не удалось загрузить настройки: ${error.message}`)
        setNoticeType('error')
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [])

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ideal-day-appearance')

      if (saved) {
        setAppearance({
          ...DEFAULT_APPEARANCE,
          ...JSON.parse(saved),
        })
      }
    } catch (error) {
      console.error('Appearance settings loading failed:', error)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.compactMode =
      String(appearance.compactMode)

    document.documentElement.dataset.reduceMotion =
      String(appearance.reduceMotion)

    try {
      localStorage.setItem(
        'ideal-day-appearance',
        JSON.stringify(appearance),
      )
    } catch (error) {
      console.error('Appearance settings saving failed:', error)
    }
  }, [appearance])

  useEffect(() => {
    function checkInstalled() {
      setInstalled(
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean(navigator.standalone),
      )
    }

    function handleOnline() {
      setOnline(true)
    }

    function handleOffline() {
      setOnline(false)
    }

    function handleControllerChange() {
      setServiceWorkerStatus('active')
    }

    checkInstalled()

    window.addEventListener('appinstalled', checkInstalled)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then((registration) => {
          setServiceWorkerStatus(
            registration?.active || navigator.serviceWorker.controller
              ? 'active'
              : 'waiting',
          )
        })
        .catch(() => setServiceWorkerStatus('error'))

      navigator.serviceWorker.addEventListener(
        'controllerchange',
        handleControllerChange,
      )
    }

    return () => {
      window.removeEventListener('appinstalled', checkInstalled)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener(
          'controllerchange',
          handleControllerChange,
        )
      }
    }
  }, [])

  function showNotice(message, type = 'info') {
    setNotice(message)
    setNoticeType(type)
  }

  async function saveServerSetting(key, value) {
    setSaving(true)
    setNotice('')

    try {
      const updated = await updateSettings({
        [key]: value,
      })

      setSettings((previous) => ({
        ...previous,
        ...updated,
      }))

      showNotice('Настройки успешно сохранены.', 'success')
    } catch (error) {
      showNotice(
        `Не удалось сохранить настройки: ${error.message}`,
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  function updateAppearance(key, value) {
    setAppearance((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  async function requestNotificationPermission() {
    if (typeof Notification === 'undefined') {
      setPermission('unsupported')
      throw new Error(
        'Этот браузер не поддерживает системные уведомления.',
      )
    }

    let currentPermission = Notification.permission

    if (currentPermission === 'default') {
      currentPermission = await Notification.requestPermission()
    }

    setPermission(currentPermission)

    if (currentPermission !== 'granted') {
      throw new Error(
        currentPermission === 'denied'
          ? 'Уведомления заблокированы в настройках браузера.'
          : 'Разрешение на уведомления не получено.',
      )
    }
  }

  async function toggleNotifications(enabled) {
    setNotificationBusy(true)
    setNotice('')

    try {
      if (enabled) {
        await requestNotificationPermission()
      }

      await saveServerSetting('notifications_enabled', enabled)
    } catch (error) {
      showNotice(error.message, 'error')
    } finally {
      setNotificationBusy(false)
    }
  }

  async function toggleNotificationSetting(key, enabled) {
    setNotificationBusy(true)
    setNotice('')

    try {
      if (enabled) {
        await requestNotificationPermission()
      }

      await saveServerSetting(key, enabled)
    } catch (error) {
      showNotice(error.message, 'error')
    } finally {
      setNotificationBusy(false)
    }
  }

  async function updateReminderMinutes(value) {
    const minutes = Number(value)

    if (
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 1440
    ) {
      return
    }

    await saveServerSetting('reminder_minutes_before', minutes)
  }

  // Отправляем новое тестовое уведомление.
  async function sendTestNotification() {
    setNotificationBusy(true)
    setNotice('')

    try {
      await requestNotificationPermission()

      const options = {
        body: 'Уведомления работают. Хорошего дня и продуктивного планирования!',
        icon: '/icons/pwa-192.png',
        badge: '/icons/pwa-192.png',

        // У каждого теста уникальный идентификатор.
        tag: `ideal-day-test-${Date.now()}`,
      }

      const registration = 'serviceWorker' in navigator
        ? await navigator.serviceWorker.getRegistration()
        : null

      if (registration?.active) {
        await registration.showNotification('Ideal Day', options)
      } else {
        new Notification('Ideal Day', options)
      }

      showNotice('Тестовое уведомление отправлено.', 'success')
    } catch (error) {
      showNotice(error.message, 'error')
    } finally {
      setNotificationBusy(false)
    }
  }

  async function installApplication() {
    if (!installPrompt) {
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)

      showNotice(
        installed
          ? 'Приложение уже установлено.'
          : isIos
            ? 'В Safari нажми «Поделиться», затем выбери «На экран Домой».'
            : 'Открой меню браузера и выбери «Установить Ideal Day» или «Создать ярлык».',
      )

      return
    }

    setInstalling(true)

    try {
      await installPrompt.prompt()

      const choice = await installPrompt.userChoice

      if (choice?.outcome === 'accepted') {
        showNotice(
          'Запрос на установку принят браузером.',
          'success',
        )
      } else {
        showNotice('Установка пока не выполнена.')
      }
    } catch (error) {
      showNotice(
        `Не удалось запустить установку: ${error.message}`,
        'error',
      )
    } finally {
      setInstalling(false)
      onInstallPromptClear?.()
    }
  }

  async function prepareOfflineAccess() {
    setNotice('')

    if (!online) {
      showNotice(
        'Для подготовки офлайн-доступа подключись к интернету.',
        'error',
      )
      return
    }

    if (!('serviceWorker' in navigator)) {
      showNotice(
        'Этот браузер не поддерживает офлайн-кэширование.',
        'error',
      )
      return
    }

    setOfflineBusy(true)

    try {
      const registration = await navigator.serviceWorker.ready

      const worker =
        navigator.serviceWorker.controller || registration.active

      if (!worker) {
        throw new Error('Service Worker ещё не активен.')
      }

      const urls = [...new Set(
        performance.getEntriesByType('resource')
          .map((entry) => {
            try {
              const url = new URL(entry.name, window.location.href)

              if (url.origin !== window.location.origin) {
                return null
              }

              if (
                !/\.(js|css|svg|png|webp|jpg|woff2?)$/i.test(
                  url.pathname,
                )
              ) {
                return null
              }

              if (/\/(sw\.js|@vite|node_modules)\b/.test(url.pathname)) {
                return null
              }

              return `${url.pathname}${url.search}`
            } catch {
              return null
            }
          })
          .filter(Boolean),
      )]

      const result = await new Promise((resolve, reject) => {
        const channel = new MessageChannel()

        const timeout = window.setTimeout(
          () => reject(
            new Error('Истекло время ожидания кэширования.'),
          ),
          12000,
        )

        channel.port1.onmessage = (event) => {
          window.clearTimeout(timeout)
          resolve(event.data)
        }

        worker.postMessage(
          {
            type: 'PRECACHE_URLS',
            urls,
          },
          [channel.port2],
        )
      })

      if (!result?.ok || result.cached < 1) {
        throw new Error(
          result?.message || 'Браузер не сохранил ресурсы.',
        )
      }

      setServiceWorkerStatus('active')

      showNotice(
        `Офлайн-доступ подготовлен. Сохранено ресурсов: ${result.cached}.`,
        'success',
      )
    } catch (error) {
      showNotice(
        `Не удалось подготовить офлайн-доступ: ${error.message}`,
        'error',
      )
    } finally {
      setOfflineBusy(false)
    }
  }

  const permissionLabel = permission === 'granted'
    ? 'Разрешено'
    : permission === 'denied'
      ? 'Заблокировано в браузере'
      : permission === 'unsupported'
        ? 'Не поддерживается'
        : 'Ещё не запрашивалось'

  const serviceWorkerReady = serviceWorkerStatus === 'active'

  const serviceWorkerLabel = serviceWorkerStatus === 'checking'
    ? 'Проверяем…'
    : serviceWorkerStatus === 'active'
      ? 'Активен'
      : serviceWorkerStatus === 'waiting'
        ? 'Ожидает активации'
        : serviceWorkerStatus === 'unsupported'
          ? 'Не поддерживается'
          : 'Ошибка регистрации'

  if (loading) {
    return (
      <main className="settings-page">
        <div className="settings-content">
          <h1>Загрузка настроек...</h1>
        </div>
      </main>
    )
  }

  return (
    <main className="settings-page">
      <div className="settings-content">
        <header className="settings-header">
          <div>
            <button
              type="button"
              className="settings-back-button"
              onClick={onOpenProfile}
            >
              ← Вернуться в профиль
            </button>

            <p className="settings-eyebrow">ПЕРСОНАЛИЗАЦИЯ</p>
            <h1>Настройки</h1>
            <p>Настрой приложение под свой режим работы.</p>
          </div>

          <span
            className={`settings-online-pill ${
              online ? 'is-online' : 'is-offline'
            }`}
          >
            <i />
            {online ? 'В сети' : 'Нет подключения'}
          </span>
        </header>

        <div className="settings-grid">
          <section
            className="settings-card"
            aria-busy={notificationBusy || saving}
          >
            <div className="settings-card-heading">
              <span className="settings-card-icon">♧</span>
              <div>
                <h2>Уведомления</h2>
                <p>Напоминания о планах и задачах</p>
              </div>
            </div>

            <Toggle
              checked={settings.notifications_enabled}
              onChange={toggleNotifications}
              label="Уведомления"
              description="Разрешить приложению отправлять уведомления."
              disabled={notificationBusy || saving}
            />

            <Toggle
              checked={settings.task_reminders_enabled}
              onChange={(value) => toggleNotificationSetting(
                'task_reminders_enabled',
                value,
              )}
              label="Напоминания о задачах"
              description="Получать напоминания перед запланированными задачами."
              disabled={
                !settings.notifications_enabled ||
                notificationBusy ||
                saving
              }
            />

            <Toggle
              checked={settings.recommendation_notifications_enabled}
              onChange={(value) => toggleNotificationSetting(
                'recommendation_notifications_enabled',
                value,
              )}
              label="Уведомления с рекомендациями"
              description="Получать рекомендации приложения."
              disabled={
                !settings.notifications_enabled ||
                notificationBusy ||
                saving
              }
            />

            <label className="settings-time-field">
              <span>Напомнить о задаче за (минут)</span>
              <input
                type="number"
                min="1"
                max="1440"
                value={settings.reminder_minutes_before}
                disabled={
                  !settings.notifications_enabled ||
                  !settings.task_reminders_enabled ||
                  saving
                }
                onChange={(event) => {
                  setSettings((previous) => ({
                    ...previous,
                    reminder_minutes_before: event.target.value,
                  }))
                }}
                onBlur={(event) => {
                  updateReminderMinutes(event.target.value)
                }}
              />
            </label>

            <div className="settings-permission-row">
              <span>Разрешение браузера</span>
              <strong>{permissionLabel}</strong>
            </div>

            <button
              className="settings-secondary-button"
              type="button"
              onClick={sendTestNotification}
              disabled={notificationBusy}
            >
              {notificationBusy
                ? 'Отправляем…'
                : 'Отправить тестовое уведомление'}
            </button>
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <span className="settings-card-icon">◐</span>
              <div>
                <h2>Внешний вид</h2>
                <p>Комфорт при ежедневном использовании</p>
              </div>
            </div>

            <Toggle
              checked={appearance.compactMode}
              onChange={(value) => updateAppearance('compactMode', value)}
              label="Компактный интерфейс"
              description="Уменьшить внутренние отступы карточек и списков."
            />

            <Toggle
              checked={appearance.reduceMotion}
              onChange={(value) => updateAppearance('reduceMotion', value)}
              label="Уменьшить анимацию"
              description="Сократить длительность переходов и анимаций."
            />

            <p className="settings-inline-note">
              Настройки внешнего вида сохраняются на этом устройстве.
            </p>
          </section>

          <section
            className="settings-card settings-pwa-card"
            aria-busy={installing}
          >
            <div className="settings-card-heading">
              <span className="settings-card-icon">▣</span>
              <div>
                <h2>Установка приложения</h2>
                <p>Открывай Ideal Day в отдельном окне</p>
              </div>
            </div>

            <div className="settings-status-row">
              <span>Статус</span>
              <strong className={installed ? 'settings-status-good' : ''}>
                {installed ? 'Установлено' : 'Доступно в браузере'}
              </strong>
            </div>

            <p className="settings-description">
              Ideal Day поддерживает установку как PWA: приложение
              запускается отдельно от вкладок браузера и использует
              собственный значок.
            </p>

            <button
              className="settings-primary-button"
              type="button"
              onClick={installApplication}
              disabled={installing}
            >
              {installing
                ? 'Открываем установку…'
                : installed
                  ? 'Приложение установлено'
                  : 'Установить Ideal Day'}
            </button>
          </section>

          <section
            className="settings-card settings-offline-card"
            aria-busy={offlineBusy}
          >
            <div className="settings-card-heading">
              <span className="settings-card-icon">⌁</span>
              <div>
                <h2>Работа без сети</h2>
                <p>Кэш приложения и локальные ресурсы</p>
              </div>
            </div>

            <div className="settings-status-row">
              <span>Service Worker</span>
              <strong
                className={serviceWorkerReady ? 'settings-status-good' : ''}
              >
                {serviceWorkerLabel}
              </strong>
            </div>

            <p className="settings-description">
              Оболочка приложения и открытые статические ресурсы могут быть
              доступны без подключения к интернету. Для работы с задачами
              и профилем требуется соединение с сервером.
            </p>

            <button
              className="settings-secondary-button"
              type="button"
              onClick={prepareOfflineAccess}
              disabled={
                offlineBusy ||
                !serviceWorkerReady ||
                !online
              }
            >
              {offlineBusy
                ? 'Сохраняем ресурсы…'
                : 'Подготовить офлайн-доступ'}
            </button>
          </section>
        </div>

        {notice && (
          <div
            className={`settings-notice is-${noticeType}`}
            role={noticeType === 'error' ? 'alert' : 'status'}
            aria-live={noticeType === 'error' ? 'assertive' : 'polite'}
          >
            {notice}
          </div>
        )}

        <section className="settings-storage-note">
          <strong>Данные приложения</strong>
          <p>
            Профиль, задачи и настройки уведомлений хранятся на сервере.
            Настройки внешнего вида сохраняются в браузере этого устройства.
          </p>
        </section>
      </div>
    </main>
  )
}

export default SettingsPage
