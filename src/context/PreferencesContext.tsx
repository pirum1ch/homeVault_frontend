import { createContext, useContext, useEffect, useState } from 'react'
import type { PageSize, Theme } from '../types'

interface PreferencesContextValue {
  theme: Theme
  pageSize: PageSize
  setTheme: (t: Theme) => void
  setPageSize: (s: PageSize) => void
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null)

function loadPref<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => loadPref('theme', 'dark'))
  const [pageSize, setPageSizeState] = useState<PageSize>(() => loadPref('pageSize', 25))

  const setTheme = (t: Theme) => {
    setThemeState(t)
    localStorage.setItem('theme', JSON.stringify(t))
  }

  const setPageSize = (s: PageSize) => {
    setPageSizeState(s)
    localStorage.setItem('pageSize', JSON.stringify(s))
  }

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else if (theme === 'light') {
      root.classList.remove('dark')
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      if (prefersDark) root.classList.add('dark')
      else root.classList.remove('dark')
    }
  }, [theme])

  return (
    <PreferencesContext.Provider value={{ theme, pageSize, setTheme, setPageSize }}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider')
  return ctx
}
