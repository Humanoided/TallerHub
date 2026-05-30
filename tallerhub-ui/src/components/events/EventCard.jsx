import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTallerHub } from '../../contexts/TallerHubContext.jsx'
import { clampText, formatDateTime } from '../../utils/format.js'
import Badge from '../ui/Badge.jsx'
import Skeleton from '../ui/Skeleton.jsx'

function statusVariant(status) {
  switch (status) {
    case 'PUBLISHED':
      return 'success'
    case 'DRAFT':
      return 'neutral'
    case 'CANCELLED':
      return 'danger'
    default:
      return 'neutral'
  }
}

export default function EventCard({ event }) {
  const { getEventImages } = useTallerHub()
  const [coverUrl, setCoverUrl] = useState(null)
  const [loadingCover, setLoadingCover] = useState(true)

  useEffect(() => {
    let active = true
    setLoadingCover(true)
    getEventImages(event.id)
      .then((imgs) => {
        if (!active) return
        const cover = (imgs || []).find((i) => i.cover || i.isCover) || (imgs || [])[0]
        setCoverUrl(cover?.url || null)
      })
      .catch(() => {
        if (!active) return
        setCoverUrl(null)
      })
      .finally(() => {
        if (!active) return
        setLoadingCover(false)
      })

    return () => {
      active = false
    }
  }, [event.id, getEventImages])

  const meta = useMemo(() => {
    return {
      when: `${formatDateTime(event.startAt)} – ${formatDateTime(event.endAt)}`,
      where: `${event.city} • ${event.venue}`
    }
  }, [event.city, event.venue, event.startAt, event.endAt])

  return (
    <article className="event-card">
      <Link to={`/events/${event.id}`} className="event-card-link" aria-label={`Ver detalle de ${event.title}`}>
        <div className="event-card-cover">
          {loadingCover ? (
            <Skeleton height={140} />
          ) : coverUrl ? (
            <img src={coverUrl} alt={event.title} />
          ) : (
            <div className="event-card-cover-placeholder" aria-hidden="true">
              <div className="event-card-cover-placeholder-text">{event.title.slice(0, 1).toUpperCase()}</div>
            </div>
          )}
        </div>

        <div className="event-card-body">
          <div className="event-card-top">
            <h3 className="event-card-title">{event.title}</h3>
            <Badge variant={statusVariant(event.status)}>{event.status}</Badge>
          </div>

          <div className="event-card-meta">
            <div>{meta.when}</div>
            <div className="muted">{meta.where}</div>
          </div>

          {event.description && <p className="event-card-desc">{clampText(event.description, 110)}</p>}

          <div className="event-card-footer">
            <div className="event-card-chip">Cupo: {event.capacity}</div>
            {event.category?.name && <div className="event-card-chip">{event.category.name}</div>}
          </div>
        </div>
      </Link>
    </article>
  )
}
