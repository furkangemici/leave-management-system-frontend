import { api } from './client'
import type { AuthResponse } from '../../types/auth.ts'
import { useAuthStore } from '../../store/auth.ts'

export type LoginRequest = { email: string; password: string }
export type ActivateRequest = { token: string; password: string; passwordConfirm: string }

export type ForgotPasswordRequest = {
  email: string;
  channel?: 'EMAIL' | 'SMS';
  phoneNumber?: string;
};

export type RoleResponse = { id: number; roleName: string }
export type DepartmentResponse = { id: number; name: string; managerId?: number | null; managerName?: string | null }

export type InviteRequest = {
  firstName: string
  lastName: string
  email: string
  jobTitle: string
  departmentId: number
  dailyWorkHours: number
  roleId?: number | null  // Made optional
}

export type UserResponse = {
  id: number
  firstName: string
  lastName: string
  email: string
  jobTitle: string
  hireDate?: string | null
  isActive?: boolean | null
  roles?: string[]
  departmentName?: string | null
  managerFullName?: string | null
  dailyWorkHours?: number | null
}

export type InviteResponse = UserResponse

export async function login(req: LoginRequest): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', req)
  return data
}

export async function activate(req: ActivateRequest): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/activate', req)
  return data
}

export async function getRoles(): Promise<RoleResponse[]> {
  const { data } = await api.get<RoleResponse[]>('/auth/roles')
  return data
}

export async function getDepartments(): Promise<DepartmentResponse[]> {
  const { data } = await api.get<DepartmentResponse[]>('/auth/departments')
  return data
}

export async function invite(req: InviteRequest): Promise<InviteResponse> {
  const { data } = await api.post<InviteResponse>('/auth/invite', req)
  return data
}

export async function forgotPassword(email: string): Promise<void> {
  const request: ForgotPasswordRequest = {
    email,
    channel: 'EMAIL' // Default to email
  };
  await api.post('/auth/forgot-password', request);
}

export type ResetPasswordRequest = {
  token: string;
  newPassword: string;
  passwordConfirm: string;  // Backend'de zorunlu alan
};

export async function resetPassword(request: ResetPasswordRequest): Promise<void> {
  await api.post('/auth/reset-password', {
    token: request.token,
    newPassword: request.newPassword,
    passwordConfirm: request.passwordConfirm
  });
}

export async function getAllUsers(): Promise<UserResponse[]> {
  try {
    console.log('Attempting to fetch users...')
    
    // Get the current auth state
    const authState = useAuthStore.getState()
    console.log('Current auth state:', {
      isAuthenticated: !!authState.token,
      userId: authState.userId,
      userEmail: authState.userEmail,
      roles: authState.roles
    })
    
    // Check if user is authenticated
    if (!authState.token) {
      throw new Error('Kullanıcı girişi yapılmamış. Lütfen giriş yapın.')
    }
    
    // Check if user has HR role or belongs to HR department
    const hasPermission = authState.roles?.some(role => ['HR'].includes(role)) || authState.departmentName === 'İnsan Kaynakları'
    if (!hasPermission) {
      throw new Error('Bu işlemi yapmak için HR yetkisi gereklidir.')
    }
    
    // Make the API request with the auth token
    const response = await api.get('/users', {
      headers: {
        'Authorization': `Bearer ${authState.token}`
      },
      params: {
        size: 1000 // Get all users to avoid pagination hiding new ones
      }
    })
    
    console.log('Raw users API response:', response)
    console.log('Users data type:', typeof response.data)
    console.log('Users data:', response.data)
    
    // Handle different response formats
    let usersData = [];
    
    if (Array.isArray(response.data)) {
      // If response is already an array, use it directly
      usersData = response.data;
    } else if (response.data && typeof response.data === 'object') {
      // If response is an object, check for common data properties
      if (Array.isArray(response.data.data)) {
        // If response has a data property that's an array
        usersData = response.data.data;
      } else if (Array.isArray(response.data.users)) {
        // If response has a users property that's an array
        usersData = response.data.users;
      } else if (response.data.content && Array.isArray(response.data.content)) {
        // If response has a content property that's an array (common in Spring Boot)
        usersData = response.data.content;
      } else {
        // If it's a single user object, wrap it in an array
        usersData = [response.data];
      }
    }
    
    console.log('Processed users data:', usersData)
    return usersData
  } catch (error: any) {
    const errorDetails = {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      url: error.config?.url,
      method: error.config?.method,
      headers: error.config?.headers,
      responseData: error.response?.data
    }
    
    console.error('Error in getAllUsers:', errorDetails)
    
    // Throw a more user-friendly error message
    if (error.response?.status === 403) {
      throw new Error('Bu işlemi yapmaya yetkiniz yok. Yönetici olarak giriş yapmalısınız.')
    } else if (error.response?.status === 401) {
      throw new Error('Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.')
    } else if (!navigator.onLine) {
      throw new Error('İnternet bağlantınız yok. Lütfen bağlantınızı kontrol edin.')
    } else {
      throw new Error(`Kullanıcılar yüklenirken bir hata oluştu: ${error.message}`)
    }
  }
}

// Change Password
export type ChangePasswordRequest = {
  currentPassword: string
  newPassword: string
  confirmNewPassword: string
}

export type MessageResponse = {
  message: string
}

export async function changePassword(req: ChangePasswordRequest): Promise<MessageResponse> {
  const { data } = await api.post<MessageResponse>('/users/change-password', req)
  return data
}

export async function deleteUser(id: number): Promise<void> {
  await api.delete(`/users/${id}`)
}

export async function deactivateUser(id: number): Promise<void> {
  await api.delete(`/users/${id}`)
}

export async function reactivateUser(id: number): Promise<void> {
  await api.put(`/users/${id}/activate`)
}
