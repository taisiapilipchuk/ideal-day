
import { useState } from 'react'
import './ChronotypeQuestionPage.css'

function ChronotypeQuestionPage({ onForward }) {
  const [selectedAnswer, setSelectedAnswer] = useState('')
  const [selectedAnswerError, setSelectedAnswerError] = useState('')

  const answers = [
    'До 6:00',
    '6:00–7:00',
    '7:00–8:00',
    '8:00–9:00',
    'После 9:00',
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
            <span className="chronotype-step-label">
              ТЕСТ ХРОНОТИПА
            </span>
          </div>

          <div className="chronotype-progress">
            <div className="chronotype-progress-info">
              <span className="chronotype-progress-question">
                Вопрос 1 из 5
              </span>

              <span className="chronotype-progress-percent">
                20%
              </span>
            </div>

            <div className="chronotype-progress-bars">
              {[1, 2, 3, 4, 5].map((step) => (
                <span
                  key={step}
                  className={`chronotype-progress-bar ${
                    step === 1 ? 'active' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <h1 className="chronotype-title">
            Во сколько вы обычно просыпаетесь?
          </h1>

          <p className="chronotype-subtitle">
            Выбери время, которое лучше всего описывает твой обычный режим.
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

export default ChronotypeQuestionPage
