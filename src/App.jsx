import { lazy, Suspense, useEffect, useState } from 'react'
import AppErrorBoundary from './components/AppErrorBoundary'
import AppNavigation from './components/AppNavigation'
import PageLoading from './components/PageLoading'
import { adaptDaySchedule, normalizeTasks, todayISO } from './utils/schedule'
import { readAppSettings } from './utils/appSettings'
import './components/AppFeedback.css'

// Route-level code splitting keeps the first load smaller and gives navigation
// a real loading state while the selected section is being downloaded.
const StartPage = lazy(() => import('./pages/StartPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const HomePage = lazy(() => import('./pages/HomePage'))
const BiorhythmsPage = lazy(() => import('./pages/BiorhythmsPage'))
const BirthDatePage = lazy(() => import('./pages/BirthDatePage'))
const ChronotypeQuestionPage = lazy(() => import('./pages/ChronotypeQuestionPage'))
const ChronotypeQuestion2Page = lazy(() => import('./pages/ChronotypeQuestion2Page'))
const ChronotypeQuestion3Page = lazy(() => import('./pages/ChronotypeQuestion3Page'))
const ChronotypeQuestion4Page = lazy(() => import('./pages/ChronotypeQuestion4Page'))
const ChronotypeQuestion5Page = lazy(() => import('./pages/ChronotypeQuestion5Page'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const TasksPage = lazy(() => import('./pages/TasksPage'))
const SchedulePage = lazy(() => import('./pages/SchedulePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

const DEFAULT_TASKS = [
  { id: 1, title: 'Подготовить презентацию', description: 'Завершить слайды и проверить материалы перед выступлением.', type: 'Интеллект', duration: 60, priority: 'Высокий', time: '09:00', preferredTime: '09:00', status: 'completed' },
  { id: 2, title: 'Изучить SQL', description: 'Повторить JOIN и выполнить практические упражнения.', type: 'Интеллект', duration: 90, priority: 'Высокий', time: '10:00', preferredTime: '10:00', status: 'planned' },
  { id: 3, title: 'Ответить на сообщения', description: '', type: 'Коммуникация', duration: 30, priority: 'Средний', time: '11:45', preferredTime: '11:45', status: 'planned' },
  { id: 4, title: 'Тренировка', description: '', type: 'Физика', duration: 60, priority: 'Средний', time: '13:00', preferredTime: '13:00', status: 'suggested' },
]

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function readTasks() {
  try {
    const saved = JSON.parse(safeStorageGet('ideal-day-tasks'))
    if (Array.isArray(saved)) return normalizeTasks(saved)
  } catch {
    // Invalid local data is replaced with the initial task set.
  }

  const seeded = DEFAULT_TASKS.map((task) => ({
    ...task,
    date: todayISO(),
    deadline: '',
    isFixed: task.status === 'completed',
    unscheduled: false,
  }))
  return adaptDaySchedule(seeded, todayISO())
}

const DEFAULT_PROFILE = {
  name: 'Александра',
  email: 'alexandra@example.com',
  birthDate: '2007-05-15',
  chronotype: 'Голубь',
}

function readProfile() {
  try {
    const saved = JSON.parse(safeStorageGet('ideal-day-profile'))
    return saved && typeof saved === 'object'
      ? { ...DEFAULT_PROFILE, ...saved }
      : DEFAULT_PROFILE
  } catch {
    return DEFAULT_PROFILE
  }
}

let lastReminderDateInMemory = null

function localDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function App() {
  const [page, setPage] = useState('start')
  const [profile, setProfile] = useState(readProfile)
  const [tasks, setTasks] = useState(readTasks)
  const [settings, setSettings] = useState(readAppSettings)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [storageWarning, setStorageWarning] = useState('')

  useEffect(() => {
    const handleInstallPrompt = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    const handleAppInstalled = () => setInstallPrompt(null)
    window.addEventListener('beforeinstallprompt', handleInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  useEffect(() => {
    const persisted = [
      safeStorageSet('ideal-day-tasks', JSON.stringify(tasks)),
      safeStorageSet('ideal-day-profile', JSON.stringify(profile)),
      safeStorageSet('ideal-day-settings', JSON.stringify(settings)),
    ].every(Boolean)

    document.documentElement.dataset.compactMode = settings.compactMode ? 'true' : 'false'
    document.documentElement.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false'

    // Defer this status update until after the current effect has completed.
    const warningTimer = window.setTimeout(() => {
      setStorageWarning(persisted
        ? ''
        : 'Не удалось сохранить данные в браузере. Проверь доступ к локальному хранилищу и свободное место.')
    }, 0)

    return () => window.clearTimeout(warningTimer)
  }, [tasks, profile, settings])

  useEffect(() => {
    if (!settings.notificationsEnabled || typeof Notification === 'undefined') return undefined
    if (Notification.permission !== 'granted') return undefined

    const checkReminder = () => {
      const now = new Date()
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      const dateKey = localDateKey(now)
      if (currentTime !== settings.reminderTime) return
      if (
        safeStorageGet('ideal-day-last-reminder-date') === dateKey
        || lastReminderDateInMemory === dateKey
      ) return

      lastReminderDateInMemory = dateKey
      safeStorageSet('ideal-day-last-reminder-date', dateKey)
      const title = 'Пора заглянуть в Ideal Day'
      const options = {
        body: 'Проверь задачи и расписание на сегодня. Хорошего дня!',
        icon: '/icons/pwa-192.png',
        badge: '/icons/pwa-192.png',
        tag: 'ideal-day-daily-reminder',
      }
      const showReminder = async () => {
        try {
          const registration = 'serviceWorker' in navigator
            ? await navigator.serviceWorker.getRegistration()
            : null
          if (registration?.active) {
            await registration.showNotification(title, options)
          } else {
            new Notification(title, options)
          }
        } catch (error) {
          console.warn('Daily reminder could not be displayed:', error)
        }
      }
      void showReminder()
    }

    checkReminder()
    const intervalId = window.setInterval(checkReminder, 15000)
    return () => window.clearInterval(intervalId)
  }, [settings.notificationsEnabled, settings.reminderTime])

  const isMainSection = ['home', 'biorhythms', 'tasks', 'schedule', 'profile', 'settings'].includes(page)

  return (
    <div className={`app${settings.compactMode ? ' app-compact' : ''}${settings.reduceMotion ? ' app-reduce-motion' : ''}`}>
      <AppErrorBoundary key={page} onReset={() => setPage('home')}>
        <Suspense fallback={<PageLoading />}>
          {page === 'start' && (
            <StartPage onRegister={() => setPage('register')} onLogin={() => setPage('login')} />
          )}

          {page === 'register' && (
            <RegisterPage onBack={() => setPage('start')} onRegister={() => setPage('birthDate')} />
          )}

          {page === 'login' && (
            <LoginPage onBack={() => setPage('start')} onLogin={() => setPage('home')} />
          )}

          {page === 'home' && (
            <HomePage
              profile={profile}
              tasks={tasks}
              onTasksChange={setTasks}
              onOpenProfile={() => setPage('profile')}
              onOpenBiorhythms={() => setPage('biorhythms')}
              onOpenTasks={() => setPage('tasks')}
              onOpenSchedule={() => setPage('schedule')}
            />
          )}

          {page === 'profile' && (
            <ProfilePage
              profile={profile}
              settings={settings}
              onProfileChange={setProfile}
              onOpenSettings={() => setPage('settings')}
            />
          )}

          {page === 'biorhythms' && (
            <BiorhythmsPage
              profile={profile}
              onOpenProfile={() => setPage('profile')}
            />
          )}

          {page === 'tasks' && (
            <TasksPage
              tasks={tasks}
              onTasksChange={setTasks}
              onOpenSchedule={() => setPage('schedule')}
            />
          )}

          {page === 'schedule' && (
            <SchedulePage
              tasks={tasks}
              onTasksChange={setTasks}
              onOpenTasks={() => setPage('tasks')}
            />
          )}

          {page === 'settings' && (
            <SettingsPage
              settings={settings}
              installPrompt={installPrompt}
              onInstallPromptClear={() => setInstallPrompt(null)}
              onSettingsChange={setSettings}
            />
          )}

          {page === 'birthDate' && (
            <BirthDatePage onForward={(birthDate) => {
              setProfile((current) => ({ ...current, birthDate }))
              setPage('chronotypeQuestion')
            }} />
          )}

          {page === 'chronotypeQuestion' && (
            <ChronotypeQuestionPage onForward={() => setPage('chronotypeQuestion2')} />
          )}

          {page === 'chronotypeQuestion2' && (
            <ChronotypeQuestion2Page
              onForward={() => setPage('chronotypeQuestion3')}
              onBack={() => setPage('chronotypeQuestion')}
            />
          )}

          {page === 'chronotypeQuestion3' && (
            <ChronotypeQuestion3Page
              onForward={() => setPage('chronotypeQuestion4')}
              onBack={() => setPage('chronotypeQuestion2')}
            />
          )}

          {page === 'chronotypeQuestion4' && (
            <ChronotypeQuestion4Page
              onForward={() => setPage('chronotypeQuestion5')}
              onBack={() => setPage('chronotypeQuestion3')}
            />
          )}

          {page === 'chronotypeQuestion5' && (
            <ChronotypeQuestion5Page
              onForward={() => setPage('home')}
              onBack={() => setPage('chronotypeQuestion4')}
            />
          )}
        </Suspense>
      </AppErrorBoundary>

      {storageWarning && <div className="app-storage-alert" role="alert">{storageWarning}</div>}

      {isMainSection && <AppNavigation activePage={page} onNavigate={setPage} />}
    </div>
  )
}

export default App
