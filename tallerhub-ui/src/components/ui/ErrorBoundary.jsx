import React from 'react'
import Button from './Button.jsx'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // En un proyecto real, aquí enviaríamos a Sentry/Datadog/etc.
    // eslint-disable-next-line no-console
    console.error('UI crashed:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="container page">
        <div className="panel">
          <div className="panel-header" style={{ marginTop: 0 }}>
            <div>
              <h1 className="h2">Ocurrió un error</h1>
              <div className="muted">La interfaz tuvo un problema inesperado. Puedes recargar o volver al inicio.</div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Button variant="secondary" onClick={() => window.location.reload()}>Recargar</Button>
              <Button onClick={() => (window.location.href = '/events')}>Ir a eventos</Button>
            </div>
          </div>

          <div className="card" style={{ padding: 16 }}>
            <div className="muted" style={{ marginBottom: 6 }}>Detalle técnico</div>
            <pre className="code" style={{ whiteSpace: 'pre-wrap' }}>{String(this.state.error?.message || this.state.error)}</pre>
          </div>
        </div>
      </div>
    )
  }
}
