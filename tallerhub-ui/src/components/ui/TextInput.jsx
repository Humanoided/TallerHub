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

export default function TextInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  error,
  hint,
  required,
  name,
  id,
  autoComplete,
  disabled,
  ...rest
}) {
  const reactId = useId()

  const resolved = useMemo(() => {
    const base = slugifyLabel(label)
    const resolvedId = id || rest.id || (base ? `th_${base}_${reactId}` : `th_input_${reactId}`)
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
      <input
        className={`input ${error ? 'input-error' : ''}`}
        id={resolved.id}
        name={resolved.name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        {...rest}
      />
      {hint && !error && <div className="field-hint">{hint}</div>}
      {error && <div className="field-error">{error}</div>}
    </label>
  )
}
