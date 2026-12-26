
import { useEffect, useState } from 'react'
import { getSettings } from '../api'
import './ProfilePage.css'

function formatBirthDate(birthDate) {
  if (!birthDate) return 'Не указана'

  const [year, month, day] = birthDate.split('-')

  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day)
  )

  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const CHRONOTYPE_NAMES = {
  lark: 'Жаворонок',
  leaning_lark: 'Склонность к жаворонку',
  pigeon: 'Голубь',
  leaning_owl: 'Склонность к сове',
  owl: 'Сова',
}

function ProfilePage({
  onOpenSettings,
  onLogout,
  user,
}) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const [settingsLoading, setSettingsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function loadSettings() {
      try {
        const settings = await getSettings()

        if (isMounted) {
          setNotificationsEnabled(
            Boolean(settings?.notifications_enabled)
          )
        }
      } catch (error) {
        console.error(
          'Не удалось загрузить настройки уведомлений:',
          error
        )
      } finally {
        if (isMounted) {
          setSettingsLoading(false)
        }
      }
    }

    loadSettings()

    return () => {
      isMounted = false
    }
  }, [])

  const username = user?.username || 'Пользователь'
  const email = user?.email || 'Не указан'
  const chronotype =
    CHRONOTYPE_NAMES[user?.chronotype] || 'Не указан'

  const avatarLetter = username
    .trim()
    .charAt(0)
    .toUpperCase() || 'П'

  function handleLogout() {
    const confirmed = window.confirm(
      'Вы действительно хотите выйти из аккаунта?'
    )

    if (confirmed) {
      onLogout?.()
    }
  }

  return (
    <main className="profile-page">
      <div className="profile-content">

        {/* Заголовок */}
        <header className="profile-header">
          <span className="profile-header-label">
            ТВОЁ ПРОСТРАНСТВО
          </span>

          <button
            className="profile-header-settings"
            type="button"
            onClick={onOpenSettings}
            aria-label="Открыть настройки"
          >
            <img
              src="/icons/profile-header-settings.svg"
              alt=""
            />
          </button>
        </header>

        {/* Вводный блок */}
        <section className="profile-intro">
          <h1 className="profile-intro-title">
            Твоё
            <br />
            пространство
          </h1>

          <p className="profile-intro-description">
            Всё о тебе и твоём ритме.
          </p>
        </section>

        {/* Карточка пользователя */}
        <section className="profile-user-card">
          <div className="profile-user-info-wrapper">
            <div className="profile-avatar">
              {avatarLetter}
            </div>

            <div className="profile-user-info">
              <h2 className="profile-user-name">
                {username}
              </h2>

              <span className="profile-user-chronotype">
                {chronotype}
              </span>
            </div>
          </div>
        </section>

        {/* Личная информация */}
        <section className="profile-section">
          <h2 className="profile-section-title">
            МОЙ РИТМ
          </h2>

          <div className="profile-menu-list">

            <div className="profile-menu-item">
              <div className="profile-menu-row">
                <span className="profile-menu-icon profile-menu-icon--date">
                  <img
                    src="/icons/calendar.svg"
                    alt=""
                  />
                </span>

                <span className="profile-menu-content">
                  <span className="profile-menu-caption">
                    Дата рождения
                  </span>

                  <span className="profile-menu-value">
                    {formatBirthDate(user?.birth_date)}
                  </span>
                </span>
              </div>
            </div>

            <div className="profile-menu-item">
              <div className="profile-menu-row">
                <span className="profile-menu-icon profile-menu-icon--date">
                  <img
                    src="/icons/profile-menu-icon--chronotype.svg"
                    alt=""
                  />
                </span>

                <span className="profile-menu-content">
                  <span className="profile-menu-caption">
                    Твой хронотип
                  </span>

                  <span className="profile-menu-value">
                    {chronotype}
                  </span>
                </span>
              </div>
            </div>

          </div>
        </section>

        {/* Настройки */}
        <section className="profile-section">
          <h2 className="profile-section-title">
            НАСТРОЙКИ
          </h2>

          <div className="profile-menu-list">
            <button
              className="profile-menu-item"
              type="button"
              onClick={onOpenSettings}
            >
              <div className="profile-menu-row">
                <span className="profile-menu-icon profile-menu-icon--date">
                  <img
                    src="/icons/profile-menu-icon--notifications.svg"
                    alt=""
                  />
                </span>

                <span className="profile-menu-content">
                  <span className="profile-menu-value">
                    Уведомления
                  </span>

                  <span className="profile-menu-caption">
                    {settingsLoading
                      ? 'Загрузка настроек...'
                      : notificationsEnabled
                        ? 'Уведомления включены'
                        : 'Напоминания выключены'}
                  </span>
                </span>
              </div>

              <span className="profile-menu-chevron">
                <img
                  src="/icons/chevron-right.svg"
                  alt=""
                />
              </span>
            </button>
          </div>
        </section>

        {/* Аккаунт */}
        <section className="profile-section profile-account-section">
          <h2 className="profile-section-title">
            АККАУНТ
          </h2>

          <div className="profile-menu-list">

            <div className="profile-menu-item">
              <div className="profile-menu-row">
                <span className="profile-menu-content">
                  <span className="profile-menu-caption">
                    Электронная почта
                  </span>

                  <span className="profile-menu-value profile-email-value">
                    {email}
                  </span>
                </span>
              </div>
            </div>

            <button
              className="profile-menu-item profile-logout-item"
              type="button"
              onClick={handleLogout}
            >
              <div className="profile-menu-row profile-menu-row--logout">
                <span className="profile-menu-icon profile-menu-icon--logout">
                  <img
                    src="/icons/profile-menu-icon--logout.svg"
                    alt=""
                  />
                </span>

                <span className="profile-menu-content">
                  <span className="profile-menu-value profile-menu-value--logout">
                    Выйти из аккаунта
                  </span>
                </span>
              </div>

              <span className="profile-menu-chevron">
                <img
                  src="/icons/chevron-right.svg"
                  alt=""
                />
              </span>
            </button>

          </div>
        </section>

      </div>
    </main>
  )
}

export default ProfilePage
