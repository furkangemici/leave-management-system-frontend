// API Service for Leave Types
import { api } from './client'
import type { 
  LeaveTypeResponse, 
  LeaveTypeCreateRequest, 
  LeaveTypeUpdateRequest 
} from '../../types/metadata'

export const getAllLeaveTypesForHR = async (): Promise<LeaveTypeResponse[]> => {
  const response = await api.get('/metadata/leave-types')
  return response.data
}

export const getLeaveTypeById = async (id: number): Promise<LeaveTypeResponse> => {
  const response = await api.get(`/metadata/leave-types/${id}`)
  return response.data
}

export const createLeaveType = async (data: LeaveTypeCreateRequest): Promise<LeaveTypeResponse> => {
  const response = await api.post('/metadata/leave-types', data)
  return response.data
}

export const updateLeaveType = async (id: number, data: LeaveTypeUpdateRequest): Promise<LeaveTypeResponse> => {
  const response = await api.put(`/metadata/leave-types/${id}`, data)
  return response.data
}

export const deleteLeaveType = async (id: number): Promise<void> => {
  await api.delete(`/metadata/leave-types/${id}`)
}
