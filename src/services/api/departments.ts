// API Service for Departments
import { api } from './client'
import type { 
  DepartmentResponse, 
  DepartmentCreateRequest, 
  DepartmentUpdateRequest 
} from '../../types/metadata'

export const getAllDepartments = async (): Promise<DepartmentResponse[]> => {
  const response = await api.get('/metadata/departments')
  return response.data
}

export const getDepartmentById = async (id: number): Promise<DepartmentResponse> => {
  const response = await api.get(`/metadata/departments/${id}`)
  return response.data
}

export const createDepartment = async (data: DepartmentCreateRequest): Promise<DepartmentResponse> => {
  const response = await api.post('/metadata/departments', data)
  return response.data
}

export const updateDepartment = async (id: number, data: DepartmentUpdateRequest): Promise<DepartmentResponse> => {
  const response = await api.put(`/metadata/departments/${id}`, data)
  return response.data
}

export const deleteDepartment = async (id: number): Promise<void> => {
  await api.delete(`/metadata/departments/${id}`)
}
