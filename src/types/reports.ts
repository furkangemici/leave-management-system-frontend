import type { ReportType } from './enums'

// Accounting Report Types
export interface AccountingReportRequest {
  startDate: string // LocalDateTime as ISO string
  endDate: string // LocalDateTime as ISO string
  type: ReportType
  departmentId?: number | null
  employeeId?: number | null
}

export interface AccountingLeaveReportRow {
  leaveRequestId: number
  employeeFullName: string
  departmentName: string
  leaveTypeName: string
  paid: boolean
  deductsFromAnnual: boolean
  documentRequired: boolean
  startDate: string // LocalDateTime as ISO string
  endDate: string // LocalDateTime as ISO string
  durationHours: number
  status: string
  attachmentCount: number
}

export interface AccountingLeaveReportResponse {
  rows: AccountingLeaveReportRow[]
}

// Sprint Report Types
export interface SprintResponse {
  id: number
  name: string
  startDate: string // LocalDate as string
  endDate: string // LocalDate as string
  durationWeeks: number
  departmentName?: string | null
  departmentId?: number | null
}

export interface SprintOverlapReportRequest {
  sprintStart: string // LocalDate as string (YYYY-MM-DD)
  sprintEnd: string // LocalDate as string (YYYY-MM-DD)
}

export interface OverlappingLeaveDetailDTO {
  employeeFullName: string
  leaveTypeName: string
  leaveStartDate: string // LocalDateTime as ISO string
  leaveEndDate: string // LocalDateTime as ISO string
  overlappingHours: number
}

export interface SprintOverlapReportDTO {
  totalLossHours: number
  overlappingLeaves: OverlappingLeaveDetailDTO[]
}
