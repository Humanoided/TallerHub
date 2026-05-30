import React from 'react'
import Button from './Button.jsx'

export default function EmptyState({ title, description, actionLabel, onAction }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">📭</div>
      <div className="empty-state-title">{title}</div>
      {description && <div className="empty-state-desc">{description}</div>}
      {actionLabel && <Button onClick={onAction}>{actionLabel}</Button>}
    </div>
  )
}
