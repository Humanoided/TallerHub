import React, { useMemo, useState } from 'react'
import { useTallerHub } from '../../contexts/TallerHubContext.jsx'
import { useConfirm } from '../../contexts/ConfirmContext.jsx'
import { useToast } from '../../contexts/ToastContext.jsx'
import TextInput from '../ui/TextInput.jsx'
import Button from '../ui/Button.jsx'
import EmptyState from '../ui/EmptyState.jsx'

export default function CategoryManager() {
  const { categories, loading, createCategory, updateCategory, deleteCategory, refreshCategories } = useTallerHub()
  const { confirm } = useConfirm()
  const { addToast } = useToast()

  const [name, setName] = useState('')
  const [search, setSearch] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase()
    return [...(categories || [])]
      .filter((c) => {
        if (!q) return true
        return String(c.name || '').toLowerCase().includes(q)
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [categories, search])

  async function handleAdd() {
    setError(null)
    const value = name.trim()
    if (!value) {
      setError('Nombre obligatorio')
      return
    }

    setBusy(true)
    try {
      await createCategory({ name: value })
      setName('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(id) {
    const ok = await confirm({
      title: 'Eliminar categoría',
      message: '¿Seguro que deseas eliminar esta categoría? Esta acción no se puede deshacer.',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger'
    })

    if (!ok) return

    setBusy(true)
    try {
      await deleteCategory(id)
      addToast('Categoría eliminada', 'info')
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  function startEdit(category) {
    setEditingId(category.id)
    setEditingName(category.name || '')
  }

  function cancelEdit() {
    setEditingId(null)
    setEditingName('')
  }

  async function saveEdit() {
    const value = editingName.trim()
    if (!value) {
      addToast('El nombre no puede estar vacío', 'error')
      return
    }

    setBusy(true)
    try {
      await updateCategory(editingId, { name: value })
      cancelEdit()
      addToast('Categoría actualizada ✅', 'success')
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2 className="h2">Categorías</h2>
          <div className="muted">Administra las categorías que se pueden asignar a los eventos.</div>
        </div>
        <Button variant="secondary" onClick={() => refreshCategories()} disabled={loading.categories}>Refrescar</Button>
      </div>

      <div className="card card-form">
        <div className="form-row">
          <TextInput
            label="Nueva categoría"
            value={name}
            onChange={setName}
            placeholder="Ej: Marketing"
            error={error}
          />
          <Button onClick={handleAdd} disabled={busy}>{busy ? 'Guardando...' : 'Agregar'}</Button>
        </div>

        <div className="form-row" style={{ marginTop: 10 }}>
          <TextInput
            label="Buscar"
            value={search}
            onChange={setSearch}
            placeholder="Filtra por nombre..."
          />
          <Button variant="secondary" onClick={() => refreshCategories()} disabled={loading.categories}>Refrescar</Button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          title="No hay categorías"
          description="Crea la primera categoría para clasificar los eventos."
        />
      ) : (
        <div className="grid">
          {sorted.map((c) => (
            <div key={c.id} className="card category-card">
              {String(editingId) === String(c.id) ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  <TextInput
                    label="Editar nombre"
                    value={editingName}
                    onChange={setEditingName}
                    placeholder="Nombre"
                  />
                  <div className="category-card-actions">
                    <Button variant="secondary" size="sm" onClick={cancelEdit} disabled={busy}>Cancelar</Button>
                    <Button size="sm" onClick={saveEdit} disabled={busy}>{busy ? 'Guardando...' : 'Guardar'}</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="category-card-name">{c.name}</div>
                  <div className="category-card-actions">
                    <Button variant="secondary" size="sm" onClick={() => startEdit(c)} disabled={busy}>Editar</Button>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(c.id)} disabled={busy}>Eliminar</Button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
