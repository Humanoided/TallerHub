import React, { useId, useMemo } from 'react'

function slugifyLabel(label) {
  if (!label) return ''
  return String(label)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

export default function SelectInput({
  label,
  value,
  onChange,
  options,
  error,
  hint,
  required,
  name,
  id,
  disabled,
  ...rest
}) {
  const reactId = useId()

  const resolved = useMemo(() => {
    const base = slugifyLabel(label)
    const resolvedId = id || rest.id || (base ? `th_${base}_${reactId}` : `th_select_${reactId}`)
    const resolvedName = name || rest.name || (base ? `th_${base}` : resolvedId)
    return { id: resolvedId, name: resolvedName }
  }, [label, id, name, reactId, rest.id, rest.name])

  return (
    <label className="field">
      {label && (
        <div className="field-label">
          <span>{label}</span>
          {required && <span className="field-required">*</span>}
        </div>
      )}
      <select
        className={`select ${error ? 'input-error' : ''}`}
        id={resolved.id}
        name={resolved.name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        {...rest}
      >
        {options.map((opt) => (
          <option key={String(opt.value)} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint && !error && <div className="field-hint">{hint}</div>}
      {error && <div className="field-error">{error}</div>}
    </label>
  )
}
