import { useState, useEffect, useRef } from 'react'
import { getAccountingReport, exportAccountingReport } from '../../services/api/accounting'
import type { AccountingReportRequest, AccountingLeaveReportResponse } from '../../types/reports'
import { ReportType } from '../../types/enums'
import { Card, CardContent } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { 
  Calendar as CalendarIcon, 
  Download, 
  Filter, 
  FileText, 
  Users, 
  Clock, 
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Search
} from 'lucide-react'

// Date Helpers
const isSameDay = (d1: Date | null, d2: Date | null) => {
  if (!d1 || !d2) return false
  return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear()
}

const addMonths = (d: Date, n: number) => {
  const newDate = new Date(d)
  newDate.setMonth(d.getMonth() + n)
  return newDate
}

const formatDateTR = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
const getMonthName = (d: Date) => d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })

const generateCalendarDays = (currDate: Date) => {
  const year = currDate.getFullYear()
  const month = currDate.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDayObj = new Date(year, month, 1)
  let startDay = firstDayObj.getDay()
  startDay = startDay === 0 ? 6 : startDay - 1
  
  const days: (Date | null)[] = []
  for (let i = 0; i < startDay; i++) days.push(null)
  for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i))
  return days
}

export default function AccountingReportPage() {
  const [report, setReport] = useState<AccountingLeaveReportResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Calendar state
  const [showStartCalendar, setShowStartCalendar] = useState(false)
  const [showEndCalendar, setShowEndCalendar] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const startCalendarRef = useRef<HTMLDivElement>(null)
  const endCalendarRef = useRef<HTMLDivElement>(null)

  const [filters, setFilters] = useState<AccountingReportRequest>({
    startDate: '',
    endDate: '',
    type: ReportType.ALL,
    departmentId: null,
    employeeId: null
  })

  // Close calendars when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (startCalendarRef.current && !startCalendarRef.current.contains(event.target as Node)) {
        setShowStartCalendar(false)
      }
      if (endCalendarRef.current && !endCalendarRef.current.contains(event.target as Node)) {
        setShowEndCalendar(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleDateSelect = (date: Date, isStart: boolean) => {
    const offset = date.getTimezoneOffset()
    const adjustedDate = new Date(date.getTime() - (offset*60*1000))
    const dateStr = adjustedDate.toISOString().slice(0, 16)

    if (isStart) {
      setFilters(prev => ({ ...prev, startDate: dateStr }))
      setShowStartCalendar(false)
    } else {
      setFilters(prev => ({ ...prev, endDate: dateStr }))
      setShowEndCalendar(false)
    }
  }

  const handleGenerateReport = async () => {
    if (!filters.startDate || !filters.endDate) {
      setError('Lütfen başlangıç ve bitiş tarihlerini seçin')
      return
    }

    try {
      setLoading(true)
      setError(null)
      const data = await getAccountingReport(filters)
      setReport(data)
      setSearchQuery('') // Reset search when new report is generated
    } catch (e: any) {
      setError('Rapor oluşturulurken hata: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleExport = async () => {
    if (!filters.startDate || !filters.endDate) {
      setError('Lütfen başlangıç ve bitiş tarihlerini seçin')
      return
    }

    try {
      setExporting(true)
      setError(null)
      const blob = await exportAccountingReport(filters)
      
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `muhasebe-raporu-${filters.startDate.split('T')[0]}-${filters.endDate.split('T')[0]}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (e: any) {
      setError('Dışa aktarma hatası: ' + e.message)
    } finally {
      setExporting(false)
    }
  }

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleString('tr-TR', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric',
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }

  const calendarDays = generateCalendarDays(currentMonth)

  // Filter report rows based on search query
  const filteredRows = report ? report.rows.filter(row => {
    const searchLower = searchQuery.toLowerCase()
    return (
      row.employeeFullName.toLowerCase().includes(searchLower) ||
      row.departmentName.toLowerCase().includes(searchLower) ||
      row.leaveTypeName.toLowerCase().includes(searchLower) ||
      row.status.toLowerCase().includes(searchLower)
    )
  }) : []

  // Calculate stats
  const stats = report ? [
    {
      label: 'Toplam Kayıt',
      value: filteredRows.length,
      icon: FileText,
      color: 'text-blue-600',
      bg: 'bg-blue-50'
    },
    {
      label: 'Toplam Çalışan',
      value: new Set(filteredRows.map(r => r.employeeFullName)).size,
      icon: Users,
      color: 'text-green-600',
      bg: 'bg-green-50'
    },
    {
      label: 'Toplam Saat',
      value: filteredRows.reduce((sum, r) => sum + r.durationHours, 0),
      icon: Clock,
      color: 'text-purple-600',
      bg: 'bg-purple-50'
    },
    {
      label: 'Ücretsiz İzin',
      value: filteredRows.filter(r => !r.paid).length,
      icon: TrendingUp,
      color: 'text-orange-600',
      bg: 'bg-orange-50'
    }
  ] : []

  return (
    <div className="space-y-6 p-1">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Muhasebe İzin Raporu</h1>
          <p className="text-gray-500 mt-1">İzin kayıtlarını filtreleyin ve detaylı raporlar oluşturun.</p>
        </div>
      </div>

      {/* Stats Cards */}
      {report && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <div key={i} className="bg-white rounded-xl border p-6 shadow-sm flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                <h3 className="text-2xl font-bold mt-2 text-gray-900">{stat.value}</h3>
              </div>
              <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                <stat.icon size={24} />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Filters Panel */}
        <Card className="lg:col-span-1 border-none shadow-sm h-fit">
          <div className="px-6 py-4 border-b bg-gray-50/50">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Filter className="w-5 h-5 text-blue-600" />
              Rapor Filtreleri
            </h3>
          </div>
          <CardContent className="pt-6 space-y-5">
            {/* Start Date */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Başlangıç Tarihi</label>
              <div className="relative" ref={startCalendarRef}>
                <button
                  type="button"
                  onClick={() => setShowStartCalendar(!showStartCalendar)}
                  className="w-full h-10 px-3 flex items-center justify-between bg-gray-50/50 border border-gray-200 rounded-xl text-sm text-gray-700 hover:bg-white hover:border-blue-400 transition-all focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <span className={!filters.startDate ? 'text-gray-400' : ''}>
                    {filters.startDate ? formatDateTR(new Date(filters.startDate)) : 'Tarih Seçin'}
                  </span>
                  <CalendarIcon size={16} className="text-gray-400" />
                </button>
                
                {showStartCalendar && (
                  <div className="absolute left-0 top-12 z-50 bg-white border border-gray-200 rounded-xl shadow-xl p-4 w-[280px]">
                    <div className="flex items-center justify-between mb-4">
                      <button type="button" onClick={() => setCurrentMonth(addMonths(currentMonth, -1))} className="p-1 hover:bg-gray-100 rounded-full text-gray-600"><ChevronLeft size={20} /></button>
                      <span className="font-semibold text-sm text-gray-900">{getMonthName(currentMonth)}</span>
                      <button type="button" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-gray-100 rounded-full text-gray-600"><ChevronRight size={20} /></button>
                    </div>
                    <div className="grid grid-cols-7 mb-2 text-center text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => <div key={d}>{d}</div>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {calendarDays.map((day, i) => {
                        if (!day) return <div key={`empty-${i}`} />
                        const isSelected = filters.startDate && isSameDay(day, new Date(filters.startDate))
                        const isToday = isSameDay(day, new Date())
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleDateSelect(day, true)}
                            className={`
                              h-8 w-full rounded-lg flex items-center justify-center text-xs transition-all relative
                              ${isSelected ? 'bg-blue-600 text-white font-medium shadow-md shadow-blue-200' : 'hover:bg-gray-100 text-gray-700'}
                              ${isToday && !isSelected ? 'text-blue-600 font-bold bg-blue-50' : ''}
                            `}
                          >
                            {day.getDate()}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* End Date */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Bitiş Tarihi</label>
              <div className="relative" ref={endCalendarRef}>
                <button
                  type="button"
                  onClick={() => setShowEndCalendar(!showEndCalendar)}
                  className="w-full h-10 px-3 flex items-center justify-between bg-gray-50/50 border border-gray-200 rounded-xl text-sm text-gray-700 hover:bg-white hover:border-blue-400 transition-all focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  <span className={!filters.endDate ? 'text-gray-400' : ''}>
                    {filters.endDate ? formatDateTR(new Date(filters.endDate)) : 'Tarih Seçin'}
                  </span>
                  <CalendarIcon size={16} className="text-gray-400" />
                </button>
                
                {showEndCalendar && (
                  <div className="absolute left-0 top-12 z-50 bg-white border border-gray-200 rounded-xl shadow-xl p-4 w-[280px]">
                    <div className="flex items-center justify-between mb-4">
                      <button type="button" onClick={() => setCurrentMonth(addMonths(currentMonth, -1))} className="p-1 hover:bg-gray-100 rounded-full text-gray-600"><ChevronLeft size={20} /></button>
                      <span className="font-semibold text-sm text-gray-900">{getMonthName(currentMonth)}</span>
                      <button type="button" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-gray-100 rounded-full text-gray-600"><ChevronRight size={20} /></button>
                    </div>
                    <div className="grid grid-cols-7 mb-2 text-center text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => <div key={d}>{d}</div>)}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {calendarDays.map((day, i) => {
                        if (!day) return <div key={`empty-${i}`} />
                        const isSelected = filters.endDate && isSameDay(day, new Date(filters.endDate))
                        const isToday = isSameDay(day, new Date())
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleDateSelect(day, false)}
                            className={`
                              h-8 w-full rounded-lg flex items-center justify-center text-xs transition-all relative
                              ${isSelected ? 'bg-blue-600 text-white font-medium shadow-md shadow-blue-200' : 'hover:bg-gray-100 text-gray-700'}
                              ${isToday && !isSelected ? 'text-blue-600 font-bold bg-blue-50' : ''}
                            `}
                          >
                            {day.getDate()}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Report Type */}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-700">Rapor Türü</label>
              <select
                value={filters.type}
                onChange={(e) => setFilters({ ...filters, type: e.target.value as ReportType })}
                className="w-full h-10 px-3 bg-gray-50/50 border border-gray-200 rounded-xl text-sm text-gray-700 focus:bg-white focus:border-blue-400 transition-all focus:outline-none focus:ring-2 focus:ring-blue-100"
              >
                <option value={ReportType.ALL}>Tümü</option>
                <option value={ReportType.UNPAID}>Ücretsiz İzinler</option>
                <option value={ReportType.DOCUMENT_REQUIRED}>Belge Gerektiren</option>
              </select>
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-2">
              <Button 
                onClick={handleGenerateReport} 
                disabled={loading} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Analiz Ediliyor...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Raporu Oluştur
                  </>
                )}
              </Button>
              <Button 
                onClick={handleExport} 
                disabled={exporting || loading || !report} 
                variant="outline" 
                className="w-full bg-white"
              >
                {exporting ? 'Hazırlanıyor...' : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Excel Olarak İndir
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Panel */}
        <div className="lg:col-span-2">
          {!report ? (
            <Card className="border-none shadow-sm h-full flex flex-col items-center justify-center p-12 text-center text-gray-500 bg-gray-50/50 border-2 border-dashed border-gray-100 min-h-[400px]">
              <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-blue-200" />
              </div>
              <h3 className="text-lg font-medium text-gray-900">Rapor Bekleniyor</h3>
              <p className="max-w-xs mx-auto mt-2">Sol taraftaki panelden filtreleri ayarlayarak raporu oluşturun.</p>
            </Card>
          ) : (
            <Card className="border-none shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b bg-gray-50/50 flex flex-col sm:flex-row gap-4 justify-between items-center">
                <h3 className="font-bold text-lg">Rapor Sonuçları</h3>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <Input 
                      placeholder="Ara..." 
                      className="pl-9 bg-white border-gray-200 rounded-xl h-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded border whitespace-nowrap">
                    {filteredRows.length} kayıt
                  </span>
                </div>
              </div>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                      <tr>
                        <th className="px-6 py-4 font-medium">Çalışan</th>
                        <th className="px-6 py-4 font-medium">Departman</th>
                        <th className="px-6 py-4 font-medium">İzin Türü</th>
                        <th className="px-6 py-4 font-medium">Ücretli</th>
                        <th className="px-6 py-4 font-medium">Yıllık</th>
                        <th className="px-6 py-4 font-medium">Belge</th>
                        <th className="px-6 py-4 font-medium">Başlangıç</th>
                        <th className="px-6 py-4 font-medium">Bitiş</th>
                        <th className="px-6 py-4 font-medium">Saat</th>
                        <th className="px-6 py-4 font-medium">Durum</th>
                        <th className="px-6 py-4 font-medium">Ek</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredRows.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="px-6 py-12 text-center text-gray-500">
                            <AlertCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                            <p className="text-lg font-medium text-gray-900">Sonuç Bulunamadı</p>
                            <p className="text-sm">Arama kriterlerinize uygun kayıt bulunmuyor.</p>
                          </td>
                        </tr>
                      ) : (
                        filteredRows.map((row) => (
                          <tr key={row.leaveRequestId} className="bg-white hover:bg-gray-50/50 transition-colors">
                            <td className="px-6 py-4 font-medium text-gray-900">{row.employeeFullName}</td>
                            <td className="px-6 py-4 text-gray-600">{row.departmentName}</td>
                            <td className="px-6 py-4 text-gray-600">{row.leaveTypeName}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${row.paid ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                {row.paid ? 'Evet' : 'Hayır'}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${row.deductsFromAnnual ? 'bg-orange-50 text-orange-700' : 'bg-gray-50 text-gray-700'}`}>
                                {row.deductsFromAnnual ? 'Evet' : 'Hayır'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-gray-600">{row.documentRequired ? 'Gerekli' : '-'}</td>
                            <td className="px-6 py-4 text-gray-600 text-xs">{formatDateTime(row.startDate)}</td>
                            <td className="px-6 py-4 text-gray-600 text-xs">{formatDateTime(row.endDate)}</td>
                            <td className="px-6 py-4 font-medium text-gray-900">{row.durationHours}</td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                                {row.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-gray-600">{row.attachmentCount}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
