// API Service for Public Holidays
import { api } from './client'
import type { 
  PublicHolidayResponse, 
  PublicHolidayCreateRequest, 
  PublicHolidayUpdateRequest,
  BulkHolidayCreateRequest
} from '../../types/leaves'

export const getAllPublicHolidays = async (): Promise<PublicHolidayResponse[]> => {
  const response = await api.get('/metadata/public-holidays')
  return response.data
}

export const getPublicHolidaysByYear = async (year: number): Promise<PublicHolidayResponse[]> => {
  const response = await api.get(`/metadata/public-holidays?year=${year}`)
  return response.data
}

export const getUpcomingHolidays = async (): Promise<PublicHolidayResponse[]> => {
  const response = await api.get('/metadata/public-holidays/upcoming')
  return response.data
}

export const getPublicHolidayById = async (id: number): Promise<PublicHolidayResponse> => {
  const response = await api.get(`/metadata/public-holidays/${id}`)
  return response.data
}

export const createPublicHoliday = async (data: PublicHolidayCreateRequest): Promise<PublicHolidayResponse> => {
  const response = await api.post('/metadata/public-holidays', data)
  return response.data
}

export const createBulkHolidays = async (data: BulkHolidayCreateRequest): Promise<PublicHolidayResponse[]> => {
  const response = await api.post('/metadata/public-holidays/bulk', data)
  return response.data
}

export const updatePublicHoliday = async (id: number, data: PublicHolidayUpdateRequest): Promise<PublicHolidayResponse> => {
  const response = await api.put(`/metadata/public-holidays/${id}`, data)
  return response.data
}

export const deletePublicHoliday = async (id: number): Promise<void> => {
  await api.delete(`/metadata/public-holidays/${id}`)
}


