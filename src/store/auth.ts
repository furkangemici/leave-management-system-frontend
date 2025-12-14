import { create } from 'zustand'

export type AuthState = {
  token: string | null
  userId: number | null
  userEmail: string | null
  roles: string[] | null
  departmentName: string | null
  setAuth: (payload: { token: string; userId: number; userEmail: string; roles: string[]; departmentName?: string }) => void
  clear: () => void
}

const STORAGE_KEY = 'auth_state_v1'

function loadInitial(): Pick<AuthState, 'token' | 'userId' | 'userEmail' | 'roles' | 'departmentName'> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { token: null, userId: null, userEmail: null, roles: null, departmentName: null }
    const parsed = JSON.parse(raw)
    return {
      token: parsed.token ?? null,
      userId: parsed.userId ?? null,
      userEmail: parsed.userEmail ?? null,
      roles: parsed.roles ?? null,
      departmentName: parsed.departmentName ?? null,
    }
  } catch {
    return { token: null, userId: null, userEmail: null, roles: null, departmentName: null }
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  ...loadInitial(),
  setAuth: ({ token, userId, userEmail, roles, departmentName }) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token, userId, userEmail, roles, departmentName })
    )
    set({ token, userId, userEmail, roles, departmentName: departmentName || null })
  },
  clear: () => {
    localStorage.removeItem(STORAGE_KEY)
    set({ token: null, userId: null, userEmail: null, roles: null, departmentName: null })
  },
}))
