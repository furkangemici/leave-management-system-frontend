import { api } from './client'
import type { UserResponse } from '../../types/user.ts'
import type { LeaveBalanceResponse } from '../../types/leaves.ts'
import type { UpdateProfileRequest } from '../../types/user.ts'

export async function getMyProfile(): Promise<UserResponse> {
  const { data } = await api.get<UserResponse>('/employees/profile')
  return data
}

export async function getMyLeaveBalances(): Promise<LeaveBalanceResponse[]> {
  const { data } = await api.get<LeaveBalanceResponse[]>('/employees/me/balance')
  return data
}

export async function updateMyProfile(payload: UpdateProfileRequest): Promise<UserResponse> {
  const { data } = await api.put<UserResponse>('/employees/profile', payload)
  return data
}
