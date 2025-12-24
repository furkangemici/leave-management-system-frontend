// API Service for Leaves
import { api } from './client'
import type { LeaveRequestResponse, LeaveApprovalHistoryResponse, LeaveTypeResponse, TeamLeaveResponseDTO, ManagerLeaveResponseDTO, AttachmentResponse, MessageResponseDto } from '../../types/leaves'

// İzin Türlerini Getir
export const getAllLeaveTypes = async (): Promise<LeaveTypeResponse[]> => {
  const response = await api.get('/leaves/types')
  return response.data
}

// Geçmiş İzinlerim
export const getMyLeaveRequests = async (): Promise<LeaveRequestResponse[]> => {
  const response = await api.get('/leaves/me')
  return response.data
}

// İzin Talebi Geçmişi (Onay Süreci)
export const getLeaveHistory = async (id: number): Promise<LeaveApprovalHistoryResponse[]> => {
  const response = await api.get(`/leaves/${id}/history`)
  return response.data
}

// İzin Talebi Oluştur (JSON)
export const createLeaveRequest = async (data: any): Promise<LeaveRequestResponse> => {
  const response = await api.post('/leaves', data)
  return response.data
}

// İzin Talebi Oluştur (Multipart - Dosyalı)
export const createLeaveRequestMultipart = async (data: any, file: File): Promise<LeaveRequestResponse> => {
  const formData = new FormData()
  formData.append('request', new Blob([JSON.stringify(data)], { type: 'application/json' }))
  formData.append('file', file)

  const response = await api.post('/leaves', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return response.data
}

// İzin İptal Et
export const cancelLeaveRequest = async (id: number): Promise<MessageResponseDto> => {
  const response = await api.delete(`/leaves/${id}`)
  return response.data
}

// --- Dosya İşlemleri ---

export const listAttachments = async (leaveRequestId: number): Promise<AttachmentResponse[]> => {
  const response = await api.get(`/leaves/${leaveRequestId}/attachments`)
  return response.data
}

export const uploadAttachment = async (leaveRequestId: number, file: File): Promise<MessageResponseDto> => {
  const formData = new FormData()
  formData.append('file', file)

  const response = await api.post(`/leaves/${leaveRequestId}/attachments`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return response.data
}

export const downloadAttachment = async (attachmentId: number): Promise<Blob> => {
  const response = await api.get(`/leaves/attachments/${attachmentId}/download`, {
    responseType: 'blob',
  })
  return response.data
}

export const downloadLeaveAttachment = async (attachmentId: number, fileName: string): Promise<void> => {
  const response = await api.get(`/leaves/attachments/${attachmentId}/download`, {
    responseType: 'blob',
  })
  
  // Create a download link and trigger it
  const url = window.URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', fileName)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}




// --- Yönetici İşlemleri ---

export const approveLeaveRequest = async (id: number, comments?: string): Promise<LeaveRequestResponse> => {
  const response = await api.post(`/leaves/${id}/approve`, null, {
    params: { comments },
  })
  return response.data
}

export const rejectLeaveRequest = async (id: number, comments?: string): Promise<LeaveRequestResponse> => {
  const response = await api.post(`/leaves/${id}/reject`, null, {
    params: { comments },
  })
  return response.data
}

export const getManagerDashboardRequests = async (): Promise<ManagerLeaveResponseDTO[]> => {
  const response = await api.get('/leaves/manager/dashboard')
  return response.data
}

export const getManagerAllRequests = async (): Promise<ManagerLeaveResponseDTO[]> => {
  const response = await api.get('/leaves/manager/all-requests')
  return response.data
}

// --- Takım Görünümü ---

export const getTeamCalendar = async (): Promise<TeamLeaveResponseDTO[]> => {
  const response = await api.get('/leaves/team-calendar')
  return response.data
}

export const getCompanyCurrentLeaves = async (): Promise<TeamLeaveResponseDTO[]> => {
  const response = await api.get('/leaves/company-current')
  return response.data
}
