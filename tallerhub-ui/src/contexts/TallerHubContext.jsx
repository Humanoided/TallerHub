import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/tallerhubApi.js'
import { safeJsonParse, safeJsonStringify } from '../utils/storage.js'
import { useAuth } from './AuthContext.jsx'

const TallerHubContext = createContext(null)

const CACHE_EVENTS = 'th_cache_events'
const CACHE_CATEGORIES = 'th_cache_categories'

export function TallerHubProvider({ children }) {
  const { currentUser } = useAuth()

  const [events, setEvents] = useState(() => safeJsonParse(localStorage.getItem(CACHE_EVENTS), []))
  const [categories, setCategories] = useState(() => safeJsonParse(localStorage.getItem(CACHE_CATEGORIES), []))

  const [myReservations, setMyReservations] = useState([])

  const [loading, setLoading] = useState({
    events: false,
    categories: false,
    myReservations: false
  })

  const [lastError, setLastError] = useState(null)

  const refreshCategories = useCallback(async () => {
    setLoading((s) => ({ ...s, categories: true }))
    setLastError(null)
    try {
      const data = await api.listCategories()
      setCategories(data)
      localStorage.setItem(CACHE_CATEGORIES, safeJsonStringify(data))
      return data
    } catch (err) {
      setLastError(err.message)
      throw err
    } finally {
      setLoading((s) => ({ ...s, categories: false }))
    }
  }, [])

  const refreshEvents = useCallback(async () => {
    setLoading((s) => ({ ...s, events: true }))
    setLastError(null)
    try {
      const data = await api.listEvents()
      setEvents(data)
      localStorage.setItem(CACHE_EVENTS, safeJsonStringify(data))
      return data
    } catch (err) {
      setLastError(err.message)
      throw err
    } finally {
      setLoading((s) => ({ ...s, events: false }))
    }
  }, [])

  const refreshMyReservations = useCallback(async () => {
    if (!currentUser?.id) {
      setMyReservations([])
      return []
    }

    setLoading((s) => ({ ...s, myReservations: true }))
    setLastError(null)
    try {
      const data = await api.listMyReservations()
      setMyReservations(data)
      return data
    } catch (err) {
      setLastError(err.message)
      throw err
    } finally {
      setLoading((s) => ({ ...s, myReservations: false }))
    }
  }, [currentUser?.id])

  // Bootstrapping initial load (cache first, then fetch)
  useEffect(() => {
    refreshCategories().catch(() => {})
    refreshEvents().catch(() => {})
  }, [refreshCategories, refreshEvents])

  useEffect(() => {
    // When user changes, reload their reservations
    if (currentUser) {
      refreshMyReservations().catch(() => {})
    } else {
      setMyReservations([])
    }
  }, [currentUser, refreshMyReservations])

  // --- Mutations (Events) ---
  const createEvent = useCallback(async (payload) => {
    const created = await api.createEvent(payload)
    // refresh list (or push)
    await refreshEvents().catch(() => {})
    return created
  }, [refreshEvents])

  const updateEvent = useCallback(async (id, payload) => {
    const updated = await api.updateEvent(id, payload)
    await refreshEvents().catch(() => {})
    return updated
  }, [refreshEvents])

  const publishEvent = useCallback(async (id) => {
    const updated = await api.publishEvent(id)
    await refreshEvents().catch(() => {})
    return updated
  }, [refreshEvents])

  const cancelEvent = useCallback(async (id) => {
    const updated = await api.cancelEvent(id)
    await refreshEvents().catch(() => {})
    return updated
  }, [refreshEvents])

  const deleteEvent = useCallback(async (id) => {
    const result = await api.deleteEvent(id)
    await refreshEvents().catch(() => {})
    return result
  }, [refreshEvents])

  // --- Mutations (Categories) ---
  const createCategory = useCallback(async (payload) => {
    const created = await api.createCategory(payload)
    await refreshCategories().catch(() => {})
    return created
  }, [refreshCategories])

  const updateCategory = useCallback(async (id, payload) => {
    const updated = await api.updateCategory(id, payload)
    await refreshCategories().catch(() => {})
    return updated
  }, [refreshCategories])

  const deleteCategory = useCallback(async (id) => {
    const result = await api.deleteCategory(id)
    await refreshCategories().catch(() => {})
    return result
  }, [refreshCategories])

  // --- Mutations (Reservations) ---
  const createReservation = useCallback(async ({ eventId }) => {
    const created = await api.createReservation({
      event: { id: eventId }
    })
    await refreshMyReservations().catch(() => {})
    return created
  }, [refreshMyReservations])

  const cancelReservation = useCallback(async (reservationId) => {
    const updated = await api.cancelReservation(reservationId)
    await refreshMyReservations().catch(() => {})
    return updated
  }, [refreshMyReservations])

  // --- Images ---
  const getEventImages = useCallback(async (eventId) => {
    return api.listImagesByEvent(eventId)
  }, [])

  const createEventImage = useCallback(async ({ eventId, url, altText, cover = false, sortOrder = 0 }) => {
    const created = await api.createEventImage({
      event: { id: Number(eventId) },
      url,
      altText: altText || null,
      cover: Boolean(cover),
      sortOrder: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0
    })

    // Si el usuario marcó cover, aseguramos el cover en backend
    if (created?.id && cover) {
      await api.setCoverImage(created.id).catch(() => {})
    }

    return created
  }, [])

  const updateEventImage = useCallback(async (id, payload) => {
    return api.updateEventImage(id, payload)
  }, [])

  const deleteEventImage = useCallback(async (id) => {
    return api.deleteEventImage(id)
  }, [])

  const setCoverImage = useCallback(async (id) => {
    return api.setCoverImage(id)
  }, [])

  const createCoverImage = useCallback(async ({ eventId, url, altText }) => {
    return createEventImage({ eventId, url, altText, cover: true, sortOrder: 0 })
  }, [createEventImage])

  // Organizer helpers
  const listOrganizerEvents = useCallback(async (organizerId) => {
    return api.listEventsByOrganizer(organizerId)
  }, [])

  const listReservationsByEvent = useCallback(async (eventId) => {
    return api.listReservationsByEvent(eventId)
  }, [])

  const listMyEventReservations = useCallback(async () => {
    return api.listMyEventReservations()
  }, [])

  const checkInByQr = useCallback(async (qrToken) => {
    const updated = await api.checkInByQr(qrToken)
    // If current user is attendee, refresh their reservations
    await refreshMyReservations().catch(() => {})
    return updated
  }, [refreshMyReservations])

  const value = useMemo(() => {
    return {
      events,
      categories,
      myReservations,
      loading,
      lastError,

      refreshEvents,
      refreshCategories,
      refreshMyReservations,

      createEvent,
      updateEvent,
      publishEvent,
      cancelEvent,
      deleteEvent,

      createCategory,
      updateCategory,
      deleteCategory,

      createReservation,
      cancelReservation,

      getEventImages,
      createEventImage,
      updateEventImage,
      deleteEventImage,
      setCoverImage,
      createCoverImage,

      listOrganizerEvents,
      listReservationsByEvent,
      listMyEventReservations,
      checkInByQr
    }
  }, [
    events,
    categories,
    myReservations,
    loading,
    lastError,
    refreshEvents,
    refreshCategories,
    refreshMyReservations,
    createEvent,
    updateEvent,
    publishEvent,
    cancelEvent,
    deleteEvent,
    createCategory,
    updateCategory,
    deleteCategory,
    createReservation,
    cancelReservation,
    getEventImages,
    createEventImage,
    updateEventImage,
    deleteEventImage,
    setCoverImage,
    createCoverImage,
    listOrganizerEvents,
    listReservationsByEvent,
    listMyEventReservations,
    checkInByQr
  ])

  return <TallerHubContext.Provider value={value}>{children}</TallerHubContext.Provider>
}

export function useTallerHub() {
  const ctx = useContext(TallerHubContext)
  if (!ctx) throw new Error('useTallerHub debe usarse dentro de TallerHubProvider')
  return ctx
}
