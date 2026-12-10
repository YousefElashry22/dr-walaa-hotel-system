import { createContext, useContext, useMemo, useState } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('dar-al-diyafa-user')) || null
    } catch {
      return null
    }
  })

  const login = async (username, password) => {
    const response = await api.post('/auth/login', { username, password })
    const { token, user: nextUser } = response.data.data
    localStorage.setItem('dar-al-diyafa-token', token)
    localStorage.setItem('dar-al-diyafa-user', JSON.stringify(nextUser))
    setUser(nextUser)
    return nextUser
  }

  const logout = () => {
    localStorage.removeItem('dar-al-diyafa-token')
    localStorage.removeItem('dar-al-diyafa-user')
    setUser(null)
  }

  const value = useMemo(() => ({
    user,
    isManager: user?.role === 'manager',
    isAuthenticated: Boolean(user),
    login,
    logout,
  }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth يجب أن يستخدم داخل AuthProvider')
  return context
}
