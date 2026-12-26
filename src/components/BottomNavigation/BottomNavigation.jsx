
import './BottomNavigation.css'

function BottomNavigation({
  activeTab,
  onOpenHome,
  onOpenBiorhythms,
  onOpenTasks,
  onOpenSchedule,
  onOpenProfile,
  onOpenSettings,
}) {
  const navigationItems = [
    {
      id: 'home',
      name: 'Главная',
      icon: '⌂',
      onClick: onOpenHome,
    },
    {
      id: 'biorhythms',
      name: 'Биоритмы',
      icon: '⌁',
      onClick: onOpenBiorhythms,
    },
    {
      id: 'tasks',
      name: 'Задачи',
      icon: '✓',
      onClick: onOpenTasks,
    },
    {
      id: 'schedule',
      name: 'Расписание',
      icon: '◷',
      onClick: onOpenSchedule,
    },
    {
      id: 'profile',
      name: 'Профиль',
      icon: '♙',
      onClick: onOpenProfile,
    },
    {
      id: 'settings',
      name: 'Настройки',
      icon: '⚙',
      onClick: onOpenSettings,
    },
  ]

  return (
    <nav
      className="bottom-navigation"
      aria-label="Основная мобильная навигация"
    >
      {navigationItems.map((item) => (
        <button
          key={item.id}
          className={`bottom-navigation-item ${
            activeTab === item.id ? 'is-active' : ''
          }`}
          type="button"
          onClick={item.onClick}
          aria-current={activeTab === item.id ? 'page' : undefined}
        >
          <span className="bottom-navigation-icon" aria-hidden="true">
            {item.icon}
          </span>

          <span className="bottom-navigation-label">
            {item.name}
          </span>
        </button>
      ))}
    </nav>
  )
}

export default BottomNavigation
