import { create } from 'zustand'

export type AuthState = {
  token: string | null
  userId: number | null
  userEmail: string | null
  firstName: string | null
  lastName: string | null
  roles: string[] | null
  departmentName: string | null
  setAuth: (payload: { token: string; userId: number; userEmail: string; firstName?: string; lastName?: string; roles: string[]; departmentName?: string }) => void
  setUser: (payload: { firstName: string; lastName: string; departmentName?: string }) => void
  clear: () => void
}

const STORAGE_KEY = 'auth_state_v1'

function loadInitial(): Pick<AuthState, 'token' | 'userId' | 'userEmail' | 'firstName' | 'lastName' | 'roles' | 'departmentName'> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { token: null, userId: null, userEmail: null, firstName: null, lastName: null, roles: null, departmentName: null }
    const parsed = JSON.parse(raw)
    return {
      token: parsed.token ?? null,
      userId: parsed.userId ?? null,
      userEmail: parsed.userEmail ?? null,
      firstName: parsed.firstName ?? null,
      lastName: parsed.lastName ?? null,
      roles: parsed.roles ?? null,
      departmentName: parsed.departmentName ?? null,
    }
  } catch {
    return { token: null, userId: null, userEmail: null, firstName: null, lastName: null, roles: null, departmentName: null }
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  ...loadInitial(),
  setAuth: ({ token, userId, userEmail, firstName, lastName, roles, departmentName }) => {
    const newState = { 
        token, 
        userId, 
        userEmail, 
        firstName: firstName || null, 
        lastName: lastName || null, 
        roles, 
        departmentName: departmentName || null 
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newState))
    set(newState)
  },
  setUser: ({ firstName, lastName, departmentName }) => {
    set((state) => {
        const newState = { ...state, firstName, lastName, departmentName: departmentName || state.departmentName }
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            token: state.token,
            userId: state.userId,
            userEmail: state.userEmail,
            firstName: newState.firstName,
            lastName: newState.lastName,
            roles: state.roles,
            departmentName: newState.departmentName
        }))
        return newState
    })
  },
  clear: () => {
    localStorage.removeItem(STORAGE_KEY)
    set({ token: null, userId: null, userEmail: null, firstName: null, lastName: null, roles: null, departmentName: null })
  },
}))
