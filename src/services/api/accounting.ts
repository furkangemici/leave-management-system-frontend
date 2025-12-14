// API Service for Accounting Reports
import { api } from './client'
import type { 
  AccountingReportRequest, 
  AccountingLeaveReportResponse 
} from '../../types/reports'

export const getAccountingReport = async (request: AccountingReportRequest): Promise<AccountingLeaveReportResponse> => {
  const response = await api.post('/reports/accounting/leaves', request)
  return response.data
}

export const exportAccountingReport = async (request: AccountingReportRequest): Promise<Blob> => {
  const response = await api.post('/reports/accounting/leaves/export', request, {
    responseType: 'blob',
  })
  return response.data
}
