import axios from 'axios'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '../../store/auth.ts'

export const api = axios.create({
  baseURL: '/api',
})

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  try {
    // Zustand store may not be initialized yet in some contexts; fallback to localStorage
    const token = useAuthStore.getState().token || JSON.parse(localStorage.getItem('auth_state_v1') || 'null')?.token
    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }
  } catch {
    // noop
  }
  return config
})

api.interceptors.response.use(
  (res: AxiosResponse) => res,
  (error: any) => {
    // Bubble up a normalized error
    const message = error?.response?.data?.message || error.message || 'İstek sırasında bir hata oluştu'
    return Promise.reject(new Error(message))
  }
)
