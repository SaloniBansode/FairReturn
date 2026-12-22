import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, AUTH_TOKEN_KEY } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(AUTH_TOKEN_KEY)
    setUser(null)
    setLoading(false)
  }, [])

  const acceptSession = useCallback(({ token, user: authenticatedUser }) => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, token)
    setUser(authenticatedUser)
    setLoading(false)
    return authenticatedUser
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => clearSession()
    const interceptorId = api.interceptors.response.use(
      response => response,
      error => {
        const url = error.config?.url || ''
        const publicAuthRequest = /\/auth\/(login|register)$/.test(url)
        if (error.response?.status === 401 && !publicAuthRequest) {
          window.dispatchEvent(new Event('fairreturn:unauthorized'))
        }
        return Promise.reject(error)
      },
    )
    window.addEventListener('fairreturn:unauthorized', handleUnauthorized)

    const token = sessionStorage.getItem(AUTH_TOKEN_KEY)
    if (!token) {
      setLoading(false)
    } else {
      api.get('/auth/me')
        .then(response => setUser(response.data.data.user))
        .catch(clearSession)
        .finally(() => setLoading(false))
    }

    return () => {
      window.removeEventListener('fairreturn:unauthorized', handleUnauthorized)
      api.interceptors.response.eject(interceptorId)
    }
  }, [clearSession])

  const login = useCallback(async credentials => {
    const response = await api.post('/auth/login', credentials)
    return acceptSession(response.data.data)
  }, [acceptSession])

  const register = useCallback(async details => {
    const response = await api.post('/auth/register', details)
    return acceptSession(response.data.data)
  }, [acceptSession])

  const logout = useCallback(async () => {
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY)
    try {
      if (token) await api.post('/auth/logout')
    } finally {
      clearSession()
    }
  }, [clearSession])

  const value = useMemo(() => ({
    user,
    loading,
    login,
    register,
    logout,
    updateUser: setUser,
  }), [user, loading, login, register, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
