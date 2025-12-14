// API Service for Reports (Sprint Overlap)
import { api } from './client'
import type { 
  SprintResponse,
  SprintOverlapReportRequest,
  SprintOverlapReportDTO
} from '../../types/reports'

// Get all sprints for dropdown
export const getAllSprints = async (): Promise<SprintResponse[]> => {
  const response = await api.get('/reports/sprints')
  return response.data
}

// Get sprint overlap report by sprint ID
export const getSprintOverlapReport = async (sprintId: number): Promise<SprintOverlapReportDTO> => {
  const response = await api.get('/reports/sprint-overlap', {
    params: { sprintId }
  })
  return response.data
}

// Get sprint overlap report with manual dates
export const getSprintOverlapReportWithDates = async (request: SprintOverlapReportRequest): Promise<SprintOverlapReportDTO> => {
  const response = await api.post('/reports/sprint-overlap', request)
  return response.data
}

// Export sprint overlap report by sprint ID
export const exportSprintOverlapReport = async (sprintId: number): Promise<Blob> => {
  const response = await api.get('/reports/sprint-overlap/export', {
    params: { sprintId },
    responseType: 'blob'
  })
  return response.data
}

// Export sprint overlap report with manual dates
export const exportSprintOverlapReportWithDates = async (request: SprintOverlapReportRequest): Promise<Blob> => {
  const response = await api.post('/reports/sprint-overlap/export', request, {
    responseType: 'blob'
  })
  return response.data
}
