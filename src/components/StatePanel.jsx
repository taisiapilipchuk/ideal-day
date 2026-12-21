import './AppFeedback.css'

function StatePanel({
  variant = 'empty',
  title,
  description,
  actionLabel,
  onAction,
}) {
  const role = variant === 'error' ? 'alert' : 'status'

  return (
    <section className={`app-state-panel is-${variant}`} role={role} aria-live="polite">
      <span className={`app-state-icon${variant === 'loading' ? ' is-spinning' : ''}`} aria-hidden="true">
        {variant === 'loading' ? '' : variant === 'error' ? '!' : '✓'}
      </span>
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {actionLabel && onAction && (
        <button type="button" className="app-feedback-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </section>
  )
}

export default StatePanel
