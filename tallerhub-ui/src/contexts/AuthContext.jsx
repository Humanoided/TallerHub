import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { setAccessToken } from '../api/http'
import { tallerhubApi } from '../api/tallerhubApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(true)

  const bootstrap = useCallback(async () => {
    setBooting(true)
    try {
      // Si hay cookie HttpOnly de refresh token, esto devuelve un accessToken nuevo.
      const data = await tallerhubApi.auth.refresh()
      if (data?.accessToken) setAccessToken(data.accessToken)
      if (data?.user) setUser(data.user)
    } catch {
      // no session
      setAccessToken(null)
      setUser(null)
    } finally {
      setBooting(false)
    }
  }, [])

  useEffect(() => {
    bootstrap()
  }, [bootstrap])

  useEffect(() => {
    const handler = () => {
      setAccessToken(null)
      setUser(null)
    }
    window.addEventListener('tallerhub:auth-expired', handler)
    return () => window.removeEventListener('tallerhub:auth-expired', handler)
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const data = await tallerhubApi.auth.login(email, password)
    if (data?.accessToken) setAccessToken(data.accessToken)
    setUser(data?.user || null)
    return data
  }, [])

  const register = useCallback(async ({ name, email, password, role }) => {
    const data = await tallerhubApi.auth.register({ name, email, password, role })
    if (data?.accessToken) setAccessToken(data.accessToken)
    setUser(data?.user || null)
    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      await tallerhubApi.auth.logout()
    } catch {
      // ignore
    } finally {
      setAccessToken(null)
      setUser(null)
    }
  }, [])

  const updateProfile = useCallback(async (changes) => {
    if (!user?.id) throw new Error('No autenticado')

    const payload = {}
    if (typeof changes?.name === 'string') payload.name = changes.name
    if (typeof changes?.email === 'string') payload.email = changes.email
    if (typeof changes?.password === 'string' && changes.password.trim()) payload.passwordHash = changes.password
    // rol solo admin
    if (changes?.role && user?.role === 'ADMIN') payload.role = changes.role

    const updated = await tallerhubApi.users.update(user.id, payload)
    // backend devuelve entidad User -> adaptamos a {id,name,email,role}
    setUser({ id: updated.id, name: updated.name, email: updated.email, role: updated.role })
    return updated
  }, [user])

  const value = useMemo(() => {
    const role = user?.role
    return {
      // new names
      user,
      booting,
      isAuthenticated: !!user,
      role,
      hasRole: (r) => (role || '').toUpperCase() === String(r || '').toUpperCase(),
      isAdmin: role === 'ADMIN',
      isOrganizer: role === 'ORGANIZER',
      isAttendee: role === 'ATTENDEE',
      login,
      register,
      logout,
      updateProfile,
      refreshSession: bootstrap,

      // aliases (compat con pantallas existentes)
      currentUser: user,
      isBootstrapping: booting,
      resetDemo: logout,
    }
  }, [user, booting, login, register, logout, updateProfile, bootstrap])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
