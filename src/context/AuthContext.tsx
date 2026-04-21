import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { setupInterceptors } from '../api/client'
import { login as apiLogin } from '../api/auth'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  token: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function loadStoredUser(): User | null {
  try {
    const stored = localStorage.getItem('user')
    if (stored) return JSON.parse(stored) as User
  } catch { /* ignore */ }
  return null
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'))
  const [user, setUser] = useState<User | null>(loadStoredUser)

  const logoutRef = useRef<() => void>(() => {})

  const logout = () => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  logoutRef.current = logout

  useEffect(() => {
    setupInterceptors(
      () => localStorage.getItem('token'),
      () => logoutRef.current()
    )
  }, [])

  const login = async (username: string, password: string) => {
    const res = await apiLogin(username, password)
    const newUser: User = { username: res.username, role: res.role as User['role'] }
    setToken(res.token)
    setUser(newUser)
    localStorage.setItem('token', res.token)
    localStorage.setItem('user', JSON.stringify(newUser))
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
