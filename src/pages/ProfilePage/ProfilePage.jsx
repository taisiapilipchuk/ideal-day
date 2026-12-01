
import { useState } from 'react'
import './ProfilePage.css'
import BottomNavigation from '../../components/BottomNavigation/BottomNavigation.jsx'

const chronotypes = [
  {
    value: 'Жаворонок',
    description: 'Ранний подъём и активное утро',
    icon: '/icons/lark.svg'
  },
  {
    value: 'Голубь',
    description: 'Баланс активности в течение дня',
    icon: '/icons/pigeon.svg'
  },
  {
    value: 'Сова',
    description: 'Поздний подъём и вечерняя энергия',
    icon: '/icons/owl.svg'
  }
]

function formatBirthDate(date) {
  if (!date) return ''

  const [year, month, day] = date.split('-')
  const parsedDate = new Date(Number(year), Number(month) - 1, Number(day))

  return parsedDate.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

function ProfilePage({ onOpenHome, onOpenBiorhythms, onOpenProfile }) {
  const [name, setName] = useState('Александра')
  const [birthDate, setBirthDate] = useState('2007-05-15')
  const [chronotype, setChronotype] = useState('Голубь')
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const [notificationHint, setNotificationHint] = useState(
    'Включи напоминания, чтобы не забывать о запланированных задачах.'
  )

  const [activeModal, setActiveModal] = useState(null)
  const [draftName, setDraftName] = useState(name)
  const [draftBirthDate, setDraftBirthDate] = useState(birthDate)
  const [draftChronotype, setDraftChronotype] = useState(chronotype)

  // Открытие модальных окон
  const openNameModal = () => {
    setDraftName(name)
    setActiveModal('name')
  }

  const openDateModal = () => {
    setDraftBirthDate(birthDate)
    setActiveModal('date')
  }

  const openChronotypeModal = () => {
    setDraftChronotype(chronotype)
    setActiveModal('chronotype')
  }

  const openNotificationsModal = () => {
    setActiveModal('notifications')
  }

  const openLogoutModal = () => {
    setActiveModal('logout')
  }

  const closeModal = () => {
    setActiveModal(null)
  }

  // Сохранение имени
  const saveName = (event) => {
    event.preventDefault()

    const trimmedName = draftName.trim()

    if (!trimmedName) return

    setName(trimmedName)
    closeModal()
  }

  // Сохранение даты рождения
  const saveBirthDate = (event) => {
    event.preventDefault()

    if (!draftBirthDate) return

    setBirthDate(draftBirthDate)
    closeModal()
  }

  // Сохранение хронотипа
  const saveChronotype = () => {
    setChronotype(draftChronotype)
    closeModal()
  }

  // Включение и отключение уведомлений
  const handleToggleNotifications = async () => {
    if (notificationsEnabled) {
      setNotificationsEnabled(false)
      setNotificationHint(
        'Напоминания выключены. Ты можешь включить их снова в любой момент.'
      )
      return
    }

    if (!('Notification' in window)) {
      setNotificationHint('Твой браузер не поддерживает уведомления.')
      return
    }

    if (Notification.permission === 'denied') {
      setNotificationHint(
        'Уведомления заблокированы в браузере. Разреши их в настройках сайта.'
      )
      return
    }

    try {
      const permission = await Notification.requestPermission()

      if (permission === 'granted') {
        setNotificationsEnabled(true)
        setNotificationHint(
          'Напоминания включены. Ты можешь отключить их в любой момент.'
        )
      } else if (permission === 'denied') {
        setNotificationHint(
          'Уведомления заблокированы. Измени разрешение в настройках браузера.'
        )
      } else {
        setNotificationHint(
          'Разрешение не получено. Ты можешь попробовать ещё раз.'
        )
      }
    } catch (error) {
      console.error('Не удалось включить уведомления:', error)
      setNotificationHint(
        'Не удалось включить уведомления. Попробуй ещё раз.'
      )
    }
  }

  // Выход из аккаунта
  const handleLogout = () => {
    // Здесь позже подключим реальный выход из аккаунта
    closeModal()
  }

  return (
    <>
      <main className="profile-page">

        {/* Заголовок */}
        <header className="profile-header">
          <span className="profile-header-label">
            ТВОЁ ПРОСТРАНСТВО
          </span>

          <div className="profile-header-controls">
            <img src="/icons/profile-header-settings.svg" alt="" />
          </div>
        </header>

        {/* Приветствие */}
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
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="profile-user-info">
              <h2 className="profile-user-name">
                {name}
              </h2>

              <span className="profile-user-chronotype">
                {chronotype.toLowerCase()}
              </span>
            </div>
          </div>

          <button
            className="profile-edit-button"
            type="button"
            aria-label="Редактировать профиль"
            onClick={openNameModal}
          >
            <img src="/icons/profile-edit.svg" alt="" />
          </button>
        </section>

        {/* Мой ритм */}
        <section className="profile-section">
          <h2 className="profile-section-title">
            МОЙ РИТМ
          </h2>

          <div className="profile-menu-list">

            {/* Дата рождения */}
            <button
              className="profile-menu-item"
              type="button"
              onClick={openDateModal}
            >
              <div className="profile-menu-row">
                <span className="profile-menu-icon profile-menu-icon--date">
                  <img src="/icons/calendar.svg" alt="" />
                </span>

                <span className="profile-menu-content">
                  <span className="profile-menu-caption">
                    Дата рождения
                  </span>

                  <span className="profile-menu-value">
                    {formatBirthDate(birthDate)}
                  </span>
                </span>
              </div>

              <span className="profile-menu-chevron">
                <img src="/icons/chevron-right.svg" alt="" />
              </span>
            </button>

            {/* Хронотип */}
            <button
              className="profile-menu-item"
              type="button"
              onClick={openChronotypeModal}
            >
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

              <span className="profile-menu-chevron">
                <img src="/icons/chevron-right.svg" alt="" />
              </span>
            </button>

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
              onClick={openNotificationsModal}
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
                    {notificationsEnabled
                      ? 'Уведомления включены'
                      : 'Напоминания о задачах и планах'}
                  </span>
                </span>
              </div>

              <span className="profile-menu-chevron">
                <img src="/icons/chevron-right.svg" alt="" />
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
            <button
              className="profile-menu-item profile-logout-item"
              type="button"
              onClick={openLogoutModal}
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
                <img src="/icons/chevron-right.svg" alt="" />
              </span>
            </button>
          </div>
        </section>

      </main>

      {/* Обычные модальные окна */}
      {activeModal && activeModal !== 'logout' && (
        <div
          className="profile-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="profile-modal"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Редактирование имени */}
            {activeModal === 'name' && (
              <form onSubmit={saveName}>
                <div className="profile-modal-header">
                  <span className="profile-modal-eyebrow">
                    ТВОЙ ПРОФИЛЬ
                  </span>

                  <button
                    className="profile-modal-close"
                    type="button"
                    onClick={closeModal}
                    aria-label="Закрыть"
                  >
                    <img src="/icons/task-add-close.svg" alt="" />
                  </button>
                </div>

                <h2 className="profile-modal-title">
                  Как тебя называть?
                </h2>

                <p className="profile-modal-description">
                  Это имя будет отображаться в твоём пространстве.
                </p>

                <div className="profile-modal-avatar">
                  {draftName.trim().charAt(0).toUpperCase() || '?'}
                </div>

                <label
                  className="profile-modal-label"
                  htmlFor="profile-name-input"
                >
                  Твоё имя
                </label>

                <input
                  id="profile-name-input"
                  className="profile-modal-input"
                  type="text"
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
                  placeholder="Введи имя"
                  maxLength={40}
                  autoFocus
                />

                <div className="profile-modal-actions">
                  <button
                    className="profile-modal-button profile-modal-button--secondary"
                    type="button"
                    onClick={closeModal}
                  >
                    Отмена
                  </button>

                  <button
                    className="profile-modal-button profile-modal-button--primary"
                    type="submit"
                    disabled={!draftName.trim()}
                  >
                    Сохранить
                  </button>
                </div>
              </form>
            )}

            {/* Изменение даты рождения */}
            {activeModal === 'date' && (
              <form onSubmit={saveBirthDate}>
                <div className="profile-modal-header">
                  <span className="profile-modal-eyebrow">
                    ТВОЙ РИТМ
                  </span>

                  <button
                    className="profile-modal-close"
                    type="button"
                    onClick={closeModal}
                    aria-label="Закрыть"
                  >
                    <img src="/icons/task-add-close.svg" alt="" />
                  </button>
                </div>

                <h2 className="profile-modal-title">
                  Когда ты родился?
                </h2>

                <p className="profile-modal-description">
                  Дата рождения нужна для расчёта твоих биоритмов.
                </p>

                <label
                  className="profile-modal-label"
                  htmlFor="profile-date-input"
                >
                  Дата рождения
                </label>

                <div className="profile-date-input-wrapper">
                  <input
                    id="profile-date-input"
                    className="profile-modal-input profile-date-input"
                    type="date"
                    value={draftBirthDate}
                    onChange={(event) => setDraftBirthDate(event.target.value)}
                    max={new Date().toLocaleDateString('en-CA')}
                    required
                  />

                  <img
                    className="profile-date-input-icon"
                    src="/icons/date-of-birth.svg"
                    alt=""
                  />
                </div>

                <div className="profile-modal-actions">
                  <button
                    className="profile-modal-button profile-modal-button--secondary"
                    type="button"
                    onClick={closeModal}
                  >
                    Отмена
                  </button>

                  <button
                    className="profile-modal-button profile-modal-button--primary"
                    type="submit"
                    disabled={!draftBirthDate}
                  >
                    Сохранить
                  </button>
                </div>
              </form>
            )}

            {/* Выбор хронотипа */}
            {activeModal === 'chronotype' && (
              <div>
                <div className="profile-modal-header">
                  <span className="profile-modal-eyebrow">
                    ТВОЙ РИТМ
                  </span>

                  <button
                    className="profile-modal-close"
                    type="button"
                    onClick={closeModal}
                    aria-label="Закрыть"
                  >
                    <img src="/icons/task-add-close.svg" alt="" />
                  </button>
                </div>

                <h2 className="profile-modal-title">
                  Твой хронотип
                </h2>

                <p className="profile-modal-description">
                  Выбери тип, который лучше всего описывает твой ритм жизни.
                </p>

                <div className="profile-chronotype-options">
                  {chronotypes.map((item) => (
                    <button
                      key={item.value}
                      className={`profile-chronotype-option ${
                        draftChronotype === item.value
                          ? 'profile-chronotype-option--active'
                          : ''
                      }`}
                      type="button"
                      onClick={() => setDraftChronotype(item.value)}
                      aria-pressed={draftChronotype === item.value}
                    >
                      <span className="profile-chronotype-symbol">
                        <img src={item.icon} alt="" />
                      </span>

                      <span className="profile-chronotype-info">
                        <span className="profile-chronotype-name">
                          {item.value}
                        </span>

                        <span className="profile-chronotype-description">
                          {item.description}
                        </span>
                      </span>

                      <span className="profile-chronotype-check">
                        {draftChronotype === item.value && (
                          <span className="profile-chronotype-check-dot" />
                        )}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="profile-modal-actions">
                  <button
                    className="profile-modal-button profile-modal-button--secondary"
                    type="button"
                    onClick={closeModal}
                  >
                    Отмена
                  </button>

                  <button
                    className="profile-modal-button profile-modal-button--primary"
                    type="button"
                    onClick={saveChronotype}
                  >
                    Сохранить
                  </button>
                </div>
              </div>
            )}

            {/* Уведомления */}
            {activeModal === 'notifications' && (
              <div className="profile-notifications-modal">
                <div className="profile-modal-header">
                  <span className="profile-modal-eyebrow">
                    ТВОЙ РИТМ
                  </span>

                  <button
                    className="profile-modal-close"
                    type="button"
                    onClick={closeModal}
                    aria-label="Закрыть"
                  >
                    <img src="/icons/task-add-close.svg" alt="" />
                  </button>
                </div>

                <h2 className="profile-modal-title">
                  Оставаться в ритме?
                </h2>

                <p className="profile-modal-description">
                  Включи уведомления, чтобы не пропускать важные задачи и планы.
                </p>

                <div className="profile-notifications-card">
                  <div className="profile-notifications-card-icon">
                    <img
                      src="/icons/profile-menu-icon--notifications.svg"
                      alt=""
                    />
                  </div>

                  <div className="profile-notifications-card-info">
                    <span className="profile-notifications-card-title">
                      Напоминания
                    </span>

                    <span className="profile-notifications-card-description">
                      Уведомления о твоих задачах
                    </span>
                  </div>

                  <button
                    className={`profile-notifications-switch ${
                      notificationsEnabled
                        ? 'profile-notifications-switch--active'
                        : ''
                    }`}
                    type="button"
                    role="switch"
                    aria-checked={notificationsEnabled}
                    aria-label="Напоминания"
                    onClick={handleToggleNotifications}
                  >
                    <span className="profile-notifications-switch-thumb" />
                  </button>
                </div>

                <p
                  className={`profile-notifications-status ${
                    notificationsEnabled
                      ? 'profile-notifications-status--active'
                      : ''
                  }`}
                >
                  {notificationsEnabled
                    ? 'Напоминания включены. Ты можешь отключить их в любой момент.'
                    : notificationHint}
                </p>

                <div className="profile-modal-actions profile-notifications-actions">
                  <button
                    className="profile-modal-button profile-modal-button--primary"
                    type="button"
                    onClick={closeModal}
                  >
                    Готово
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Подтверждение выхода — в стиле удаления задачи */}
      {activeModal === 'logout' && (
        <div
          className="task-delete-confirm-overlay"
          onClick={closeModal}
        >
          <div
            className="task-delete-confirm"
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="task-delete-header">
              <div className="task-delete-confirm-icon">
                <img
                  src="/icons/profile-menu-icon--logout.svg"
                  alt=""
                />
              </div>

              <h3 className="task-delete-confirm-title">
                Уже уходишь?
              </h3>
            </div>

            <p className="task-delete-confirm-description">
              Ты действительно хочешь выйти из своего аккаунта?
              Тебе придётся войти снова, чтобы вернуться к своему ритму.
            </p>

            <div className="task-delete-confirm-actions">
              <button
                className="task-delete-confirm-cancel"
                type="button"
                onClick={closeModal}
              >
                Остаться
              </button>

              <button
                className="task-delete-confirm-submit"
                type="button"
                onClick={handleLogout}
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Нижняя навигация */}
      <BottomNavigation
        activeTab="profile"
        onOpenHome={onOpenHome}
        onOpenBiorhythms={onOpenBiorhythms}
        onOpenProfile={onOpenProfile}
      />
    </>
  )
}

export default ProfilePage
