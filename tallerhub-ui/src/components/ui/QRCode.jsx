import React, { useEffect, useState } from 'react'
import QRCodeLib from 'qrcode'

/**
 * QRCode
 * ------
 * Renderiza un QR (dataURL) a partir de un texto.
 * Útil para mostrar el qrToken de la reserva de forma visual.
 */
export default function QRCode({ value, size = 180, className = '' }) {
  const [dataUrl, setDataUrl] = useState(null)

  useEffect(() => {
    let mounted = true
    if (!value) {
      setDataUrl(null)
      return
    }

    QRCodeLib.toDataURL(
      String(value),
      {
        margin: 1,
        width: size
      },
      (err, url) => {
        if (!mounted) return
        if (err) {
          setDataUrl(null)
          return
        }
        setDataUrl(url)
      }
    )

    return () => {
      mounted = false
    }
  }, [value, size])

  if (!value) return null

  return (
    <div className={`qr ${className}`.trim()}>
      {dataUrl ? (
        <img src={dataUrl} alt="QR" width={size} height={size} />
      ) : (
        <div className="qr-fallback" style={{ width: size, height: size }}>
          <div className="muted">QR</div>
        </div>
      )}
    </div>
  )
}
