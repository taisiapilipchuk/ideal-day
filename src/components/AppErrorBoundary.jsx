import { Component } from 'react'
import './AppFeedback.css'

class AppErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('Ideal Day page error:', error)
  }

  handleReset = () => {
    this.setState({ hasError: false })
    this.props.onReset?.()
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="app-error-screen" role="alert">
          <div className="app-error-icon" aria-hidden="true">!</div>
          <p className="app-feedback-eyebrow">НЕ УДАЛОСЬ ОТКРЫТЬ РАЗДЕЛ</p>
          <h1>Что-то пошло не так</h1>
          <p>Произошла ошибка при отображении страницы. Можно вернуться на главную или перезагрузить приложение.</p>
          <div className="app-error-actions">
            <button type="button" className="app-feedback-primary" onClick={this.handleReset}>
              На главную
            </button>
            <button type="button" className="app-feedback-secondary" onClick={() => window.location.reload()}>
              Перезагрузить
            </button>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}

export default AppErrorBoundary
