import { apiFetch } from './http'

// Structured client (new)
export const tallerhubApi = {
  health: {
    ping: () => apiFetch('/api/health', { auth: false }),
  },

  auth: {
    login: (email, password) => apiFetch('/api/auth/login', { method: 'POST', auth: false, body: { email, password } }),
    register: ({ name, email, password, role }) => apiFetch('/api/auth/register', { method: 'POST', auth: false, body: { name, email, password, role } }),
    refresh: () => apiFetch('/api/auth/refresh', { method: 'POST', auth: false }),
    logout: () => apiFetch('/api/auth/logout', { method: 'POST', auth: false }),
    me: () => apiFetch('/api/auth/me'),
  },

  categories: {
    list: () => apiFetch('/api/categories', { auth: false }),
    get: (id) => apiFetch(`/api/categories/${id}`, { auth: false }),
    create: (payload) => apiFetch('/api/categories', { method: 'POST', body: payload }),
    update: (id, payload) => apiFetch(`/api/categories/${id}`, { method: 'PUT', body: payload }),
    remove: (id) => apiFetch(`/api/categories/${id}`, { method: 'DELETE' }),
  },

  events: {
    list: () => apiFetch('/api/events', { auth: false }),
    get: (id) => apiFetch(`/api/events/${id}`, { auth: false }),
    byStatus: (status) => apiFetch(`/api/events/status/${status}`, { auth: false }),
    mine: () => apiFetch('/api/events/me'),
    byOrganizer: (organizerId) => apiFetch(`/api/events/organizer/${organizerId}`),
    create: (payload) => apiFetch('/api/events', { method: 'POST', body: payload }),
    update: (id, payload) => apiFetch(`/api/events/${id}`, { method: 'PUT', body: payload }),
    publish: (id) => apiFetch(`/api/events/${id}/publish`, { method: 'PUT' }),
    cancel: (id) => apiFetch(`/api/events/${id}/cancel`, { method: 'PUT' }),
    remove: (id) => apiFetch(`/api/events/${id}`, { method: 'DELETE' }),
  },

  eventImages: {
    listByEvent: (eventId) => apiFetch(`/api/event-images/event/${eventId}`, { auth: false }),
    create: (payload) => apiFetch('/api/event-images', { method: 'POST', body: payload }),
    update: (id, payload) => apiFetch(`/api/event-images/${id}`, { method: 'PUT', body: payload }),
    setCover: (id) => apiFetch(`/api/event-images/${id}/cover`, { method: 'PUT' }),
    remove: (id) => apiFetch(`/api/event-images/${id}`, { method: 'DELETE' }),
  },

  reservations: {
    create: (payload) => apiFetch('/api/reservations', { method: 'POST', body: payload }),
    my: () => apiFetch('/api/reservations/me'),
    myEvents: () => apiFetch('/api/reservations/my-events'),
    get: (id) => apiFetch(`/api/reservations/${id}`),
    byUser: (userId) => apiFetch(`/api/reservations/user/${userId}`),
    byEvent: (eventId) => apiFetch(`/api/reservations/event/${eventId}`),
    cancel: (id) => apiFetch(`/api/reservations/${id}/cancel`, { method: 'PUT' }),
    checkin: (qrToken) => apiFetch(`/api/reservations/checkin/${encodeURIComponent(qrToken)}`, { method: 'PUT' }),
    remove: (id) => apiFetch(`/api/reservations/${id}`, { method: 'DELETE' }),
  },

  users: {
    list: () => apiFetch('/api/users'),
    get: (id) => apiFetch(`/api/users/${id}`),
    create: (payload) => apiFetch('/api/users', { method: 'POST', body: payload }),
    update: (id, payload) => apiFetch(`/api/users/${id}`, { method: 'PUT', body: payload }),
    remove: (id) => apiFetch(`/api/users/${id}`, { method: 'DELETE' }),
  },

  sessions: {
    list: () => apiFetch('/api/refresh-tokens'),
    my: () => apiFetch('/api/refresh-tokens/me'),
    get: (id) => apiFetch(`/api/refresh-tokens/${id}`),
    revoke: (id) => apiFetch(`/api/refresh-tokens/${id}/revoke`, { method: 'PUT' }),
    remove: (id) => apiFetch(`/api/refresh-tokens/${id}`, { method: 'DELETE' }),
  },
}

// Back-compat client (old name + flat methods used across the UI)
export const api = {
  health: () => apiFetch('/api/health', { auth: false }),

  // Auth
  authLogin: (payload) => tallerhubApi.auth.login(payload.email, payload.password),
  authRegister: (payload) => tallerhubApi.auth.register(payload),
  authRefresh: () => tallerhubApi.auth.refresh(),
  authLogout: () => tallerhubApi.auth.logout(),
  authMe: () => tallerhubApi.auth.me(),

  // Users
  createUser: (payload) => apiFetch('/api/users', { method: 'POST', body: payload }),
  listUsers: () => apiFetch('/api/users'),
  getUser: (id) => apiFetch(`/api/users/${id}`),
  getUserByEmail: (email) => apiFetch(`/api/users/email/${encodeURIComponent(email)}`),
  updateUser: (id, payload) => apiFetch(`/api/users/${id}`, { method: 'PUT', body: payload }),
  deleteUser: (id) => apiFetch(`/api/users/${id}`, { method: 'DELETE' }),

  // Categories
  listCategories: () => apiFetch('/api/categories', { auth: false }),
  createCategory: (payload) => apiFetch('/api/categories', { method: 'POST', body: payload }),
  updateCategory: (id, payload) => apiFetch(`/api/categories/${id}`, { method: 'PUT', body: payload }),
  deleteCategory: (id) => apiFetch(`/api/categories/${id}`, { method: 'DELETE' }),

  // Events
  listEvents: () => apiFetch('/api/events', { auth: false }),
  getEvent: (id) => apiFetch(`/api/events/${id}`, { auth: false }),
  listEventsByStatus: (status) => apiFetch(`/api/events/status/${status}`, { auth: false }),
  listEventsByOrganizer: (organizerId) => apiFetch(`/api/events/organizer/${organizerId}`),
  listMyEvents: () => apiFetch('/api/events/me'),
  createEvent: (payload) => apiFetch('/api/events', { method: 'POST', body: payload }),
  updateEvent: (id, payload) => apiFetch(`/api/events/${id}`, { method: 'PUT', body: payload }),
  publishEvent: (id) => apiFetch(`/api/events/${id}/publish`, { method: 'PUT' }),
  cancelEvent: (id) => apiFetch(`/api/events/${id}/cancel`, { method: 'PUT' }),
  deleteEvent: (id) => apiFetch(`/api/events/${id}`, { method: 'DELETE' }),

  // Reservations
  listReservations: () => apiFetch('/api/reservations'),
  listMyReservations: () => apiFetch('/api/reservations/me'),
  listMyEventReservations: () => apiFetch('/api/reservations/my-events'),
  getReservation: (id) => apiFetch(`/api/reservations/${id}`),
  listReservationsByUser: (userId) => apiFetch(`/api/reservations/user/${userId}`),
  listReservationsByEvent: (eventId) => apiFetch(`/api/reservations/event/${eventId}`),
  createReservation: (payload) => apiFetch('/api/reservations', { method: 'POST', body: payload }),
  cancelReservation: (id) => apiFetch(`/api/reservations/${id}/cancel`, { method: 'PUT' }),
  checkInByQr: (qrToken) => apiFetch(`/api/reservations/checkin/${encodeURIComponent(qrToken)}`, { method: 'PUT' }),
  deleteReservation: (id) => apiFetch(`/api/reservations/${id}`, { method: 'DELETE' }),

  // Event Images
  listImagesByEvent: (eventId) => apiFetch(`/api/event-images/event/${eventId}`, { auth: false }),
  createEventImage: (payload) => apiFetch('/api/event-images', { method: 'POST', body: payload }),
  updateEventImage: (id, payload) => apiFetch(`/api/event-images/${id}`, { method: 'PUT', body: payload }),
  deleteEventImage: (id) => apiFetch(`/api/event-images/${id}`, { method: 'DELETE' }),
  setCoverImage: (id) => apiFetch(`/api/event-images/${id}/cover`, { method: 'PUT' }),

  // Refresh Tokens (Sessions)
  listRefreshTokens: () => apiFetch('/api/refresh-tokens'),
  listMyRefreshTokens: () => apiFetch('/api/refresh-tokens/me'),
  listRefreshTokensByUser: (userId) => apiFetch(`/api/refresh-tokens/user/${userId}`),
  createRefreshToken: (payload) => apiFetch('/api/refresh-tokens', { method: 'POST', body: payload }),
  revokeRefreshToken: (id) => apiFetch(`/api/refresh-tokens/${id}/revoke`, { method: 'PUT' }),
  deleteRefreshToken: (id) => apiFetch(`/api/refresh-tokens/${id}`, { method: 'DELETE' }),
}
