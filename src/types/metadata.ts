import type { RequestUnit } from './enums'

// Department Types
export interface DepartmentResponse {
  id: number
  name: string
  managerId?: number | null
  managerName?: string | null
}

export interface DepartmentCreateRequest {
  name: string
  managerId?: number | null
}

export interface DepartmentUpdateRequest {
  name: string
  managerId?: number | null
}

// Leave Type Types
export interface LeaveTypeResponse {
  id: number
  name: string
  isPaid: boolean
  deductsFromAnnual: boolean
  documentRequired?: boolean
  workflowDefinition?: string | null
  requestUnit: RequestUnit
}

export interface LeaveTypeCreateRequest {
  name: string
  isPaid: boolean
  deductsFromAnnual: boolean
  documentRequired?: boolean
  workflowDefinition?: string | null
  requestUnit: RequestUnit
}

export interface LeaveTypeUpdateRequest {
  name: string
  isPaid: boolean
  deductsFromAnnual: boolean
  documentRequired?: boolean
  workflowDefinition?: string | null
  requestUnit: RequestUnit
}

// Public Holiday Types
export interface PublicHolidayResponse {
  id: number
  name: string
  date: string // LocalDate as string
}

export interface PublicHolidayCreateRequest {
  name: string
  date: string // LocalDate as string (YYYY-MM-DD)
}

export interface PublicHolidayUpdateRequest {
  name: string
  date: string // LocalDate as string (YYYY-MM-DD)
}
