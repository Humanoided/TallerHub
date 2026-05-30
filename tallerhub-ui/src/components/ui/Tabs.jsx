import React from 'react'

/**
 * Tabs (UI)
 * tabs: [{ id, label }]
 */
export default function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist" aria-label="Secciones">
      {tabs.map((t) => {
        const active = t.id === value
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`tab ${active ? 'active' : ''}`}
            onClick={() => onChange?.(t.id)}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}
