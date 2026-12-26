
import { useState, useEffect } from 'react'
import { registerUser, getCurrentUser } from './api'

import RegisterPage from './pages/RegisterPage'
import LoginPage from './pages/LoginPage'
import HomePage from './pages/HomePage'
import BiorhythmsPage from './pages/BiorhythmsPage'
import BirthDatePage from './pages/BirthDatePage'
import ChronotypeQuestionPage from './pages/ChronotypeQuestionPage'
import ChronotypeQuestion2Page from './pages/ChronotypeQuestion2Page'
import ChronotypeQuestion3Page from './pages/ChronotypeQuestion3Page'
import ChronotypeQuestion4Page from './pages/ChronotypeQuestion4Page'
import ChronotypeQuestion5Page from './pages/ChronotypeQuestion5Page'
import ProfilePage from './pages/ProfilePage'
import TasksPage from './pages/TasksPage'
import SchedulePage from './pages/SchedulePage'
import SettingsPage from './pages/SettingsPage'

import AppNavigation from './components/AppNavigation'
import BottomNavigation from './components/BottomNavigation/BottomNavigation'

const MOBILE_MEDIA_QUERY = '(max-width: 640px)'

function getIsMobileViewport() {
  if (typeof window === 'undefined') {
    return false
  }

  return window.matchMedia(MOBILE_MEDIA_QUERY).matches
}

function App() {
  const [isMobileViewport, setIsMobileViewport] = useState(
    getIsMobileViewport,
  )

  // Страница входа теперь является первой страницей приложения
  // и для компьютера, и для телефона.
  const [page, setPage] = useState('login')

  const [registrationError, setRegistrationError] = useState('')
  const [currentUser, setCurrentUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [installPrompt, setInstallPrompt] = useState(null)

  const [registrationData, setRegistrationData] = useState({
    username: '',
    email: '',
    password: '',
    birth_date: '',
    answers: ['', '', '', '', ''],
  })

  // Изменяем только режим навигации при изменении ширины.
  // Открытая страница входа или регистрации сохраняется.
  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY)

    function handleViewportChange() {
      setIsMobileViewport(mediaQuery.matches)
    }

    handleViewportChange()

    mediaQuery.addEventListener('change', handleViewportChange)

    return () => {
      mediaQuery.removeEventListener('change', handleViewportChange)
    }
  }, [])

  // Проверяем авторизацию при запуске приложения.
  useEffect(() => {
    async function checkAuth() {
      const token = localStorage.getItem('access_token')

      if (!token) {
        setCheckingAuth(false)
        return
      }

      try {
        const user = await getCurrentUser()
        setCurrentUser(user)
        setPage('home')
      } catch {
        localStorage.removeItem('access_token')
        setCurrentUser(null)
        setPage('login')
      } finally {
        setCheckingAuth(false)
      }
    }

    checkAuth()
  }, [])

  // Получаем событие установки PWA от браузера.
  useEffect(() => {
    function handleBeforeInstallPrompt(event) {
      event.preventDefault()
      setInstallPrompt(event)
    }

    function handleAppInstalled() {
      setInstallPrompt(null)
    }

    window.addEventListener(
      'beforeinstallprompt',
      handleBeforeInstallPrompt,
    )

    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt,
      )

      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  function updateRegistrationData(data) {
    setRegistrationData((previous) => ({
      ...previous,
      ...data,
    }))
  }

  function updateChronotypeAnswer(index, answer) {
    setRegistrationData((previous) => {
      const answers = [...previous.answers]
      answers[index] = answer

      return {
        ...previous,
        answers,
      }
    })
  }

  async function handleCompleteRegistration(answer) {
    const chronotypeMap = {
      'Определенно «жаворонок»': 'lark',
      'Скорее «жаворонок», чем «сова»': 'lark',
      'Ни то, ни другое (аритмик)': 'pigeon',
      'Скорее «сова», чем «жаворонок»': 'owl',
      'Определенно «сова»': 'owl',
    }

    const userData = {
      username: registrationData.username,
      email: registrationData.email,
      password: registrationData.password,
      birth_date: registrationData.birth_date,
      chronotype: chronotypeMap[answer],
    }

    setRegistrationError('')

    try {
      await registerUser(userData)
      setPage('login')
    } catch (error) {
      setRegistrationError(error.message)
    }
  }

  async function handleLogin() {
    const user = await getCurrentUser()
    setCurrentUser(user)
    setPage('home')
  }

  function handleLogout() {
    localStorage.removeItem('access_token')
    setCurrentUser(null)
    setInstallPrompt(null)
    setPage('login')
  }

  function handleNavigate(nextPage) {
    setPage(nextPage)
  }

  if (checkingAuth) {
    return <div>Загрузка...</div>
  }

  const authenticatedPages = [
    'home',
    'biorhythms',
    'tasks',
    'schedule',
    'profile',
    'settings',
  ]

  const showAppNavigation =
    Boolean(currentUser) && authenticatedPages.includes(page)

  const showMobileNavigation =
    showAppNavigation && isMobileViewport

  return (
    <div className="app">
      {showAppNavigation && (
        <AppNavigation
          activePage={page}
          onNavigate={handleNavigate}
        />
      )}

      {page === 'login' && (
        <LoginPage
          onBack={() => setPage('login')}
          onLogin={handleLogin}
          onRegister={() => setPage('register')}
        />
      )}

      {page === 'register' && (
        <RegisterPage
          onBack={() => setPage('login')}
          onLogin={() => setPage('login')}
          onRegister={(data) => {
            updateRegistrationData(data)
            setPage('birthDate')
          }}
        />
      )}

      {page === 'home' && (
        <HomePage
          user={currentUser}
          onOpenProfile={() => setPage('profile')}
          onOpenBiorhythms={() => setPage('biorhythms')}
          onOpenTasks={() => setPage('tasks')}
          onOpenSchedule={() => setPage('schedule')}
        />
      )}

      {page === 'profile' && (
        <ProfilePage
          user={currentUser}
          onOpenHome={() => setPage('home')}
          onOpenSettings={() => setPage('settings')}
          onLogout={handleLogout}
        />
      )}

      {page === 'biorhythms' && (
        <BiorhythmsPage
          user={currentUser}
          onOpenHome={() => setPage('home')}
          onOpenProfile={() => setPage('profile')}
        />
      )}

      {page === 'tasks' && (
        <TasksPage
          user={currentUser}
          onOpenHome={() => setPage('home')}
          onOpenSchedule={() => setPage('schedule')}
          onOpenBiorhythms={() => setPage('biorhythms')}
          onOpenProfile={() => setPage('profile')}
        />
      )}

      {page === 'schedule' && (
        <SchedulePage
          user={currentUser}
          onOpenHome={() => setPage('home')}
          onOpenTasks={() => setPage('tasks')}
          onOpenBiorhythms={() => setPage('biorhythms')}
          onOpenProfile={() => setPage('profile')}
        />
      )}

      {page === 'settings' && (
        <SettingsPage
          installPrompt={installPrompt}
          onInstallPromptClear={() => setInstallPrompt(null)}
          onOpenProfile={() => setPage('profile')}
        />
      )}

      {page === 'birthDate' && (
        <BirthDatePage
          onForward={(birth_date) => {
            updateRegistrationData({ birth_date })
            setPage('chronotypeQuestion')
          }}
        />
      )}

      {page === 'chronotypeQuestion' && (
        <ChronotypeQuestionPage
          onForward={(answer) => {
            updateChronotypeAnswer(0, answer)
            setPage('chronotypeQuestion2')
          }}
        />
      )}

      {page === 'chronotypeQuestion2' && (
        <ChronotypeQuestion2Page
          onForward={(answer) => {
            updateChronotypeAnswer(1, answer)
            setPage('chronotypeQuestion3')
          }}
          onBack={() => setPage('chronotypeQuestion')}
        />
      )}

      {page === 'chronotypeQuestion3' && (
        <ChronotypeQuestion3Page
          onForward={(answer) => {
            updateChronotypeAnswer(2, answer)
            setPage('chronotypeQuestion4')
          }}
          onBack={() => setPage('chronotypeQuestion2')}
        />
      )}

      {page === 'chronotypeQuestion4' && (
        <ChronotypeQuestion4Page
          onForward={(answer) => {
            updateChronotypeAnswer(3, answer)
            setPage('chronotypeQuestion5')
          }}
          onBack={() => setPage('chronotypeQuestion3')}
        />
      )}

      {page === 'chronotypeQuestion5' && (
        <>
          <ChronotypeQuestion5Page
            onForward={handleCompleteRegistration}
            onBack={() => setPage('chronotypeQuestion4')}
          />

          {registrationError && (
            <p className="chronotype-error">
              {registrationError}
            </p>
          )}
        </>
      )}

      {showMobileNavigation && (
        <BottomNavigation
          activeTab={page}
          onOpenHome={() => setPage('home')}
          onOpenBiorhythms={() => setPage('biorhythms')}
          onOpenTasks={() => setPage('tasks')}
          onOpenSchedule={() => setPage('schedule')}
          onOpenProfile={() => setPage('profile')}
          onOpenSettings={() => setPage('settings')}
        />
      )}
    </div>
  )
}

export default App
