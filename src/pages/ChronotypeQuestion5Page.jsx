
import { useState } from 'react'
import './ChronotypeQuestionPage.css'

function ChronotypeQuestion5Page({ onForward, onBack }) {
  const [selectedAnswer, setSelectedAnswer] = useState('')
  const [selectedAnswerError, setSelectedAnswerError] = useState('')

  const answers = [
    'Определенно «жаворонок»',
    'Скорее «жаворонок», чем «сова»',
    'Ни то, ни другое (аритмик)',
    'Скорее «сова», чем «жаворонок»',
    'Определенно «сова»',
  ]

  function handleForward() {
    setSelectedAnswerError('')

    if (!selectedAnswer) {
      setSelectedAnswerError('Выберите вариант ответа')
      return
    }

    onForward(selectedAnswer)
  }

  return (
    <main className="chronotype-page">
      <div className="chronotype-content">
        <header className="chronotype-header">
          <div className="chronotype-top">
            <button
              className="chronotype-back-button"
              type="button"
              onClick={onBack}
            >
              ← Назад
            </button>

            <span className="chronotype-step-label">
              ТЕСТ ХРОНОТИПА
            </span>
          </div>

          <div className="chronotype-progress">
            <div className="chronotype-progress-info">
              <span className="chronotype-progress-question">
                Вопрос 5 из 5
              </span>

              <span className="chronotype-progress-percent">
                100%
              </span>
            </div>

            <div className="chronotype-progress-bars">
              {[1, 2, 3, 4, 5].map((step) => (
                <span
                  key={step}
                  className="chronotype-progress-bar active"
                />
              ))}
            </div>
          </div>

          <h1 className="chronotype-title">
            К какому типу людей вы себя относите?
          </h1>

          <p className="chronotype-subtitle">
            Выбери вариант, который лучше всего описывает твой естественный ритм.
          </p>
        </header>

        <div className="chronotype-options">
          {answers.map((answer) => (
            <button
              key={answer}
              type="button"
              className={`chronotype-option ${
                selectedAnswer === answer ? 'selected' : ''
              }`}
              onClick={() => {
                setSelectedAnswer(answer)
                setSelectedAnswerError('')
              }}
              aria-pressed={selectedAnswer === answer}
            >
              <span className="chronotype-option-text">
                {answer}
              </span>

              <span className="chronotype-radio">
                {selectedAnswer === answer && (
                  <span className="chronotype-radio-selected" />
                )}
              </span>
            </button>
          ))}
        </div>

        {selectedAnswerError && (
          <p className="chronotype-error" role="alert">
            {selectedAnswerError}
          </p>
        )}

        <button
          className="chronotype-next-button"
          type="button"
          onClick={handleForward}
        >
          Продолжить
        </button>
      </div>
    </main>
  )
}

export default ChronotypeQuestion5Page
