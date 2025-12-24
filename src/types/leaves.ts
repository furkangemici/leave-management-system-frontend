export type RequestStatus = 'PENDING_APPROVAL' | 'APPROVED_HR' | 'APPROVED_MANAGER' | 'APPROVED' | 'REJECTED' | 'CANCELLED'

export type LeaveRequestResponse = {
  id: number
  leaveTypeName: string
  startDate: string
  endDate: string
  duration: number
  status: RequestStatus
  reason?: string | null
  workflowNextApproverRole?: string | null
  createdAt: string
}

export type LeaveBalanceResponse = {
  leaveTypeId: number
  leaveTypeName: string
  year: number
  totalHours: number
  hoursUsed: number
  remainingHours: number
  totalDays: number
  daysUsed: number
  remainingDays: number
}

export type LeaveTypeResponse = {
  id: number
  name: string
  description?: string
  defaultDaysPerYear?: number
  requiresApproval: boolean
  active: boolean
}

export type LeaveApprovalHistoryResponse = {
  id: number
  approverFullName: string
  action: RequestStatus
  comments?: string
  createdAt: string
}

export type TeamLeaveResponseDTO = {
  employeeFullName: string
  departmentName: string
  leaveTypeName: string
  startDate: string
  endDate: string
  totalHours: number
}

export type ApprovalHistoryDTO = {
  id: number
  approverFullName: string
  action: RequestStatus
  comments?: string
  createdAt: string
}

export type ManagerLeaveResponseDTO = {
  leaveRequestId: number
  employeeFullName: string
  employeeDepartmentName: string
  employeeRoles?: string[]
  leaveTypeName: string
  startDate: string
  endDate: string
  duration: number
  currentStatus: RequestStatus
  workflowNextApproverRole: string
  approvalHistory: ApprovalHistoryDTO[]
  reason?: string | null
  attachments?: AttachmentResponse[]
}

export type AttachmentResponse = {
  id: number
  fileName: string
  fileType: string
  uploadDate: string
}

export type MessageResponseDto = {
  message: string
}

// Resmi Tatil Şablonları
export type HolidayTemplateResponse = {
  id: number
  name: string
  code: string
  durationDays: number
  isHalfDayBefore: boolean
  isMovable: boolean
  fixedDate?: string | null
}

// Resmi Tatiller
export type PublicHolidayResponse = {
  id: number
  name: string
  startDate: string
  endDate: string
  year: number
  durationDays: number
  isHalfDay: boolean
}

// Toplu Tatil Oluşturma
export type BulkHolidayCreateRequest = {
  year: number
  holidays: {
    templateId: number
    startDate: string
    endDate?: string | null
  }[]
}

// Tekil Tatil Oluşturma
export type PublicHolidayCreateRequest = {
  name: string
  startDate: string
  endDate?: string | null
  isHalfDay: boolean
}

// Tatil Güncelleme
export type PublicHolidayUpdateRequest = {
  name: string
  startDate: string
  endDate?: string | null
  isHalfDay: boolean
}
