// Enum types matching backend - using type unions for erasableSyntaxOnly compatibility

export type RequestUnit = 'HOUR' | 'DAY'

export const RequestUnit = {
  HOUR: 'HOUR' as RequestUnit,
  DAY: 'DAY' as RequestUnit
}

export type ReportType = 'UNPAID' | 'DOCUMENT_REQUIRED' | 'ALL'

export const ReportType = {
  UNPAID: 'UNPAID' as ReportType,
  DOCUMENT_REQUIRED: 'DOCUMENT_REQUIRED' as ReportType,
  ALL: 'ALL' as ReportType
}

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'

export const RequestStatus = {
  PENDING: 'PENDING' as RequestStatus,
  APPROVED: 'APPROVED' as RequestStatus,
  REJECTED: 'REJECTED' as RequestStatus,
  CANCELLED: 'CANCELLED' as RequestStatus
}
