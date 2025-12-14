import { api } from './client'
import type { HolidayTemplateResponse } from '../../types/leaves'

/**
 * Tüm tatil şablonlarını getirir
 */
export async function getAllHolidayTemplates(): Promise<HolidayTemplateResponse[]> {
  const response = await api.get<HolidayTemplateResponse[]>('/holiday-templates')
  return response.data
}

