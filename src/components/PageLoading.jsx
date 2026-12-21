import './AppFeedback.css'

function PageLoading() {
  return (
    <main className="app-loading-screen" role="status" aria-live="polite" aria-busy="true">
      <span className="app-feedback-spinner" aria-hidden="true" />
      <strong>Загружаем раздел…</strong>
      <span>Подготавливаем интерфейс Ideal Day</span>
    </main>
  )
}

export default PageLoading
