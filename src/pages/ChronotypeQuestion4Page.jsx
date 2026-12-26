
import { useState } from 'react'
import './ChronotypeQuestionPage.css'

function ChronotypeQuestion4Page({ onForward, onBack }) {
  const [selectedAnswer, setSelectedAnswer] = useState('')
  const [selectedAnswerError, setSelectedAnswerError] = useState('')

  const answers = [
    'Очень легко, я сразу бодр',
    'Довольно легко',
    'Нейтрально / по-разному',
    'Довольно тяжело, чувствую разбитость',
    'Очень тяжело, требуется много времени на "раскачку"',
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
                Вопрос 4 из 5
              </span>

              <span className="chronotype-progress-percent">
                80%
              </span>
            </div>

            <div className="chronotype-progress-bars">
              {[1, 2, 3, 4, 5].map((step) => (
                <span
                  key={step}
                  className={`chronotype-progress-bar ${
                    step <= 4 ? 'active' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <h1 className="chronotype-title">
            Насколько легко вам просыпаться и чувствовать себя отдохнувшим в первые 30 минут после подъёма?
          </h1>

          <p className="chronotype-subtitle">
            Выбери вариант, который лучше всего описывает твоё самочувствие утром.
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

export default ChronotypeQuestion4Page
