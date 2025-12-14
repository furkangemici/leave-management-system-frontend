// API Service for Sprint Management
import { api } from './client'

export interface CreateSprintRequest {
  name: string
  startDate: string // LocalDate as string (YYYY-MM-DD)
  endDate: string // LocalDate as string (YYYY-MM-DD)
  durationWeeks: number
}

export interface UpdateSprintRequest {
  name: string
  startDate: string // LocalDate as string (YYYY-MM-DD)
  endDate: string // LocalDate as string (YYYY-MM-DD)
  durationWeeks: number
}

export interface SprintResponse {
  id: number
  name: string
  startDate: string // LocalDate as string
  endDate: string // LocalDate as string
  durationWeeks: number
  departmentName?: string | null
  departmentId?: number | null
}

export const getAllSprints = async (): Promise<SprintResponse[]> => {
  const response = await api.get('/sprints')
  return response.data
}

export const getSprintById = async (id: number): Promise<SprintResponse> => {
  const response = await api.get(`/sprints/${id}`)
  return response.data
}

export const createSprint = async (data: CreateSprintRequest): Promise<SprintResponse> => {
  const response = await api.post('/sprints', data)
  return response.data
}

export const updateSprint = async (id: number, data: UpdateSprintRequest): Promise<SprintResponse> => {
  const response = await api.put(`/sprints/${id}`, data)
  return response.data
}

export const deleteSprint = async (id: number): Promise<void> => {
  await api.delete(`/sprints/${id}`)
}
