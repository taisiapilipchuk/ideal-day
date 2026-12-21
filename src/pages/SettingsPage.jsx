import { useEffect, useState } from 'react'
import './SettingsPage.css'

function Toggle({ checked, onChange, label, description, disabled = false }) {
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
  settings,
  installPrompt,
  onInstallPromptClear,
  onSettingsChange,
}) {
  const [permission, setPermission] = useState(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )
  const [installed, setInstalled] = useState(false)
  const [serviceWorkerStatus, setServiceWorkerStatus] = useState(
    () => ('serviceWorker' in navigator ? 'checking' : 'unsupported'),
  )
  const [online, setOnline] = useState(navigator.onLine)
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('info')
  const [offlineBusy, setOfflineBusy] = useState(false)
  const [notificationBusy, setNotificationBusy] = useState(false)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    const checkInstalled = () => setInstalled(
      window.matchMedia('(display-mode: standalone)').matches || Boolean(navigator.standalone),
    )
    checkInstalled()
    window.addEventListener('appinstalled', checkInstalled)

    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    const handleControllerChange = () => setServiceWorkerStatus('active')
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((registration) => {
        setServiceWorkerStatus(
          registration?.active || navigator.serviceWorker.controller ? 'active' : 'waiting',
        )
      }).catch(() => setServiceWorkerStatus('error'))
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)
    }

    return () => {
      window.removeEventListener('appinstalled', checkInstalled)
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      if ('serviceWorker' in navigator) navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
    }
  }, [])

  function updateSetting(key, value) {
    onSettingsChange({ ...settings, [key]: value })
  }

  async function toggleNotifications(enabled) {
    setNotice('')
    if (!enabled) {
      updateSetting('notificationsEnabled', false)
      setNotice('Напоминания отключены.')
      setNoticeType('info')
      return
    }

    if (typeof Notification === 'undefined') {
      setPermission('unsupported')
      setNotice('Этот браузер не поддерживает системные уведомления.')
      setNoticeType('error')
      return
    }

    setNotificationBusy(true)
    try {
      let currentPermission = Notification.permission
      if (currentPermission === 'default') {
        try {
          currentPermission = await Notification.requestPermission()
        } catch {
          currentPermission = 'denied'
        }
      }
      setPermission(currentPermission)

      if (currentPermission === 'granted') {
        updateSetting('notificationsEnabled', true)
        setNotice('Напоминания включены. Они отправляются, пока приложение открыто в браузере.')
        setNoticeType('success')
      } else {
        updateSetting('notificationsEnabled', false)
        setNotice(currentPermission === 'denied'
          ? 'Браузер запретил уведомления. Разреши их в настройках сайта и попробуй снова.'
          : 'Разрешение на уведомления не получено.')
        setNoticeType('error')
      }
    } finally {
      setNotificationBusy(false)
    }
  }

  async function sendTestNotification() {
    setNotice('')
    if (typeof Notification === 'undefined') {
      setNotice('Этот браузер не поддерживает системные уведомления.')
      setNoticeType('error')
      setPermission('unsupported')
      return
    }

    setNotificationBusy(true)
    try {
      let currentPermission = Notification.permission
      if (currentPermission === 'default') {
        try {
          currentPermission = await Notification.requestPermission()
        } catch {
          currentPermission = 'denied'
        }
        setPermission(currentPermission)
      }

      if (currentPermission !== 'granted') {
        setNotice(currentPermission === 'denied'
          ? 'Уведомления заблокированы в браузере. Разреши их в настройках сайта.'
          : 'Сначала разреши уведомления в браузере.')
        setNoticeType('error')
        return
      }

      const notificationOptions = {
        body: 'Уведомления работают. Хорошего дня и продуктивного планирования!',
        icon: '/icons/pwa-192.png',
        badge: '/icons/pwa-192.png',
        tag: 'ideal-day-test',
      }

      const registration = 'serviceWorker' in navigator
        ? await navigator.serviceWorker.getRegistration()
        : null

      if (registration?.active) {
        await registration.showNotification('Ideal Day', notificationOptions)
      } else {
        new Notification('Ideal Day', notificationOptions)
      }

      setNotice('Тестовое уведомление отправлено.')
      setNoticeType('success')
    } catch (error) {
      console.error('Test notification failed:', error)
      setNotice('Не удалось показать уведомление. Проверь разрешения браузера и настройки Windows.')
      setNoticeType('error')
    } finally {
      setNotificationBusy(false)
    }
  }

  async function installApplication() {
    if (!installPrompt) {
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
      setNotice(installed
        ? 'Приложение уже установлено.'
        : isIos
          ? 'В Safari нажми «Поделиться», затем выбери «На экран Домой».'
          : 'Открой меню браузера и выбери «Установить Ideal Day» или «Создать ярлык».')
      setNoticeType('info')
      return
    }

    setInstalling(true)
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      if (choice?.outcome === 'accepted') {
        setInstalled(true)
        setNotice('Запрос на установку принят браузером.')
        setNoticeType('success')
      } else {
        setNotice('Установка пока не выполнена. Её можно запустить позже из меню браузера.')
        setNoticeType('info')
      }
    } catch (error) {
      console.error('PWA install prompt failed:', error)
      setNotice('Браузер не смог запустить установку. Используй меню браузера.')
      setNoticeType('error')
    } finally {
      setInstalling(false)
      onInstallPromptClear?.()
    }
  }

  async function prepareOfflineAccess() {
    setNotice('')
    if (!online) {
      setNotice('Для подготовки офлайн-доступа сначала подключись к интернету.')
      setNoticeType('error')
      return
    }
    if (!('serviceWorker' in navigator)) {
      setNotice('Этот браузер не поддерживает офлайн-кэширование приложения.')
      setNoticeType('error')
      return
    }
    setOfflineBusy(true)
    try {
      const registration = await navigator.serviceWorker.ready
      const worker = navigator.serviceWorker.controller || registration.active
      if (!worker) throw new Error('Service Worker ещё не активен')

      const urls = [...new Set(
        performance.getEntriesByType('resource')
          .map((entry) => {
            try {
              const url = new URL(entry.name, window.location.href)
              if (url.origin !== window.location.origin) return null
              if (!(/\.(js|css|svg|png|webp|jpg|woff2?)$/i.test(url.pathname))) return null
              if (/\/(sw\.js|@vite|node_modules)\b/.test(url.pathname)) return null
              return `${url.pathname}${url.search}`
            } catch {
              return null
            }
          })
          .filter(Boolean),
      )]

      const result = await new Promise((resolve, reject) => {
        const channel = new MessageChannel()
        const timeout = window.setTimeout(() => reject(new Error('Истекло время ожидания кэширования')), 12000)
        channel.port1.onmessage = (event) => {
          window.clearTimeout(timeout)
          resolve(event.data)
        }
        worker.postMessage({ type: 'PRECACHE_URLS', urls }, [channel.port2])
      })

      if (!result?.ok || result.cached < 1) {
        throw new Error(result?.message || 'Браузер не сохранил ресурсы. Открой основные разделы при подключённом интернете и повтори попытку.')
      }
      setServiceWorkerStatus('active')
      setNotice(`Офлайн-доступ подготовлен. Сохранено ресурсов: ${result.cached}. Теперь основные разделы можно проверить без интернета.`)
      setNoticeType('success')
    } catch (error) {
      setNotice(`Не удалось подготовить офлайн-доступ: ${error.message}`)
      setNoticeType('error')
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

  return (
    <main className="settings-page">
      <div className="settings-content">
        <header className="settings-header">
          <div>
            <p className="settings-eyebrow">ПЕРСОНАЛИЗАЦИЯ</p>
            <h1>Настройки</h1>
            <p>Настрой приложение под свой режим работы.</p>
          </div>
          <span className={`settings-online-pill ${online ? 'is-online' : 'is-offline'}`}>
            <i />{online ? 'В сети' : 'Нет подключения'}
          </span>
        </header>

        <div className="settings-grid">
          <section className="settings-card" aria-busy={notificationBusy}>
            <div className="settings-card-heading">
              <span className="settings-card-icon">♧</span>
              <div><h2>Уведомления</h2><p>Напоминания о планах и задачах</p></div>
            </div>
            <Toggle
              checked={settings.notificationsEnabled}
              onChange={toggleNotifications}
              label="Ежедневное напоминание"
              description="Показывать напоминание в выбранное время, пока приложение открыто."
              disabled={notificationBusy}
            />
            <label className="settings-time-field">
              <span>Время напоминания</span>
              <input
                type="time"
                value={settings.reminderTime}
                disabled={!settings.notificationsEnabled}
                onChange={(event) => updateSetting('reminderTime', event.target.value)}
              />
            </label>
            <div className="settings-permission-row">
              <span>Разрешение браузера</span><strong>{permissionLabel}</strong>
            </div>
            <button className="settings-secondary-button" type="button" onClick={sendTestNotification} disabled={notificationBusy}>
              {notificationBusy ? 'Отправляем…' : 'Отправить тестовое уведомление'}
            </button>
          </section>

          <section className="settings-card">
            <div className="settings-card-heading">
              <span className="settings-card-icon">◐</span>
              <div><h2>Внешний вид</h2><p>Комфорт при ежедневном использовании</p></div>
            </div>
            <Toggle
              checked={settings.compactMode}
              onChange={(value) => updateSetting('compactMode', value)}
              label="Компактный интерфейс"
              description="Уменьшить внутренние отступы карточек и списков."
            />
            <Toggle
              checked={settings.reduceMotion}
              onChange={(value) => updateSetting('reduceMotion', value)}
              label="Уменьшить анимацию"
              description="Сократить длительность переходов и анимаций."
            />
            <p className="settings-inline-note">Настройки внешнего вида сохраняются на этом устройстве.</p>
          </section>

          <section className="settings-card settings-pwa-card" aria-busy={installing}>
            <div className="settings-card-heading">
              <span className="settings-card-icon">▣</span>
              <div><h2>Установка приложения</h2><p>Открывай Ideal Day в отдельном окне</p></div>
            </div>
            <div className="settings-status-row">
              <span>Статус</span>
              <strong className={installed ? 'settings-status-good' : ''}>{installed ? 'Установлено' : 'Доступно в браузере'}</strong>
            </div>
            <p className="settings-description">Ideal Day поддерживает установку как PWA: приложение запускается отдельно от вкладок браузера и использует собственный значок.</p>
            <button className="settings-primary-button" type="button" onClick={installApplication} disabled={installing}>
              {installing ? 'Открываем установку…' : installed ? 'Приложение установлено' : 'Установить Ideal Day'}
            </button>
          </section>

          <section className="settings-card settings-offline-card" aria-busy={offlineBusy}>
            <div className="settings-card-heading">
              <span className="settings-card-icon">⌁</span>
              <div><h2>Работа без сети</h2><p>Кэш приложения и локальные данные</p></div>
            </div>
            <div className="settings-status-row">
              <span>Service Worker</span>
              <strong className={`${serviceWorkerReady ? 'settings-status-good' : ''} ${serviceWorkerStatus === 'checking' ? 'is-checking' : ''}`.trim()}>{serviceWorkerLabel}</strong>
            </div>
            <p className="settings-description">После первой загрузки приложение сохраняет оболочку и открытые ресурсы. Задачи, профиль и настройки хранятся в localStorage этого браузера.</p>
            <button className="settings-secondary-button" type="button" onClick={prepareOfflineAccess} disabled={offlineBusy || !serviceWorkerReady || !online}>
              {offlineBusy ? 'Сохраняем ресурсы…' : 'Подготовить офлайн-доступ'}
            </button>
            <p className="settings-inline-note">Синхронизации между устройствами и облачного резервного копирования пока нет.</p>
          </section>
        </div>

        {notice && <div className={`settings-notice is-${noticeType}`} role={noticeType === 'error' ? 'alert' : 'status'} aria-live={noticeType === 'error' ? 'assertive' : 'polite'}>{notice}</div>}

        <section className="settings-storage-note">
          <strong>Данные приложения</strong>
          <p>Профиль, задачи и предпочтения сохраняются локально в браузере. Очистка данных сайта может удалить эти сведения.</p>
        </section>

      </div>
    </main>
  )
}

export default SettingsPage
