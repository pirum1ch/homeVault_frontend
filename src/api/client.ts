import axios from 'axios'

// Use empty baseURL in dev so Vite proxy handles requests (avoids CORS)
// In production, set VITE_API_BASE_URL if serving from different origin
const BASE_URL = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE_URL || '')

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
})

export function setupInterceptors(
  getToken: () => string | null,
  onUnauthorized: () => void
) {
  apiClient.interceptors.request.use((config) => {
    const token = getToken()
    if (token && !config.url?.includes('/api/auth/login')) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        onUnauthorized()
      }
      return Promise.reject(error)
    }
  )
}
