import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'

import { AuthProvider } from './context/AuthContext'
import { PreferencesProvider } from './context/PreferencesContext'
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute'
import { RootLayout } from './layouts/RootLayout'

import { LoginPage } from './pages/LoginPage'
import { UserFilesPage } from './pages/UserFilesPage'
import { UserProfilePage } from './pages/UserProfilePage'
import { AdminUsersPage } from './pages/AdminUsersPage'
import { NasConnectionsPage } from './pages/NasConnectionsPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 10000, retry: 1 },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <PreferencesProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<RootLayout />}>
                  <Route path="/files" element={<UserFilesPage />} />
                  <Route path="/profile" element={<UserProfilePage />} />

                  <Route element={<AdminRoute />}>
                    <Route path="/admin/users" element={<AdminUsersPage />} />
                    <Route path="/admin/nas" element={<NasConnectionsPage />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/files" replace />} />
            </Routes>
          </BrowserRouter>

          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#1e1e1e',
                color: '#e8e8e8',
                border: '1px solid #2a2a2a',
                fontSize: 13,
              },
            }}
          />
        </PreferencesProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
