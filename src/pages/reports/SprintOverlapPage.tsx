import { useState, useEffect } from 'react'
import { 
  getAllSprints, 
  getSprintOverlapReport, 
  getSprintOverlapReportWithDates,
  exportSprintOverlapReport,
  exportSprintOverlapReportWithDates
} from '../../services/api/reports'
import type { SprintResponse, SprintOverlapReportDTO, SprintOverlapReportRequest } from '../../types/reports'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { FileBarChart, Calendar as CalendarIcon, Download, Search, AlertTriangle, Clock, ArrowRight, Filter, AlertCircle, ChevronLeft } from 'lucide-react'

// --- Date Helpers (Copied from CreateLeaveRequestPage) ---

const isSameDay = (d1: Date | null, d2: Date | null) => {
  if (!d1 || !d2) return false
  return d1.getDate() === d2.getDate() && d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear()
}

const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6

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
  let startDay = firstDayObj.getDay() // 0=Sun, 1=Mon
  
  // Pazartesi(1) -> 0, Salı(2) -> 1 ... Pazar(0) -> 6
  startDay = startDay === 0 ? 6 : startDay - 1
  
  const days: (Date | null)[] = []
  
  // Empty slots
  for (let i = 0; i < startDay; i++) {
    days.push(null)
  }
  
  // Days
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(year, month, i))
  }
  
  return days
}

const isDateInRange = (date: Date, start: Date | null, end: Date | null) => {
  if (!start || !end) return false
  const time = date.getTime()
  return time >= start.getTime() && time <= end.getTime()
}

// ---------------------------------------------

export default function SprintOverlapPage() {
  const [sprints, setSprints] = useState<SprintResponse[]>([])
  const [report, setReport] = useState<SprintOverlapReportDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  const [useManualDates, setUseManualDates] = useState(false)
  const [selectedSprintId, setSelectedSprintId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Calendar State
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [startDate, setStartDate] = useState<Date | null>(null)
  const [endDate, setEndDate] = useState<Date | null>(null)

  useEffect(() => {
    loadSprints()
  }, [])

  const loadSprints = async () => {
    try {
      const data = await getAllSprints()
      setSprints(data)
    } catch (e: any) {
      setError('Sprint listesi yüklenemedi: ' + e.message)
    }
  }

  const handleDateClick = (day: Date) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(day)
      setEndDate(null)
    } else {
      // startDate var, endDate yok
      if (day < startDate) {
        setStartDate(day)
        setEndDate(null)
      } else {
        setEndDate(day)
      }
    }
  }

  const getManualDatesRequest = (): SprintOverlapReportRequest => {
    // Local date to YYYY-MM-DD
    const formatToYMD = (d: Date) => {
        const offset = d.getTimezoneOffset()
        const local = new Date(d.getTime() - (offset * 60 * 1000))
        return local.toISOString().split('T')[0]
    }
    return {
        sprintStart: startDate ? formatToYMD(startDate) : '',
        sprintEnd: endDate ? formatToYMD(endDate) : ''
    }
  }

  const handleGenerateReport = async () => {
    try {
      setLoading(true)
      setError(null)
      
      if (useManualDates) {
        if (!startDate || !endDate) {
          setError('Lütfen başlangıç ve bitiş tarihlerini seçin')
          setLoading(false)
          return
        }
        const request = getManualDatesRequest()
        const data = await getSprintOverlapReportWithDates(request)
        setReport(data)
      } else {
        if (!selectedSprintId) {
          setError('Lütfen bir sprint seçin')
          setLoading(false)
          return
        }
        const data = await getSprintOverlapReport(selectedSprintId)
        setReport(data)
      }
    } catch (e: any) {
      setError('Rapor oluşturulurken hata: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleExport = async () => {
    try {
      setExporting(true)
      setError(null)
      let blob: Blob
      
      if (useManualDates) {
        if (!startDate || !endDate) {
          setError('Lütfen başlangıç ve bitiş tarihlerini seçin')
          setExporting(false)
          return
        }
        const request = getManualDatesRequest()
        blob = await exportSprintOverlapReportWithDates(request)
      } else {
        if (!selectedSprintId) {
          setError('Lütfen bir sprint seçin')
          setExporting(false)
          return
        }
        blob = await exportSprintOverlapReport(selectedSprintId)
      }
      
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `sprint-cakisma-raporu.xlsx`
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
        hour: '2-digit', 
        minute: '2-digit' 
    })
  }
  
  const calendarDays = generateCalendarDays(currentMonth)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Sprint Çakışma Raporu</h1>
          <p className="text-gray-500 mt-1">Sprint planlaması sırasında izinlerden kaynaklanan kapasite kayıplarını analiz edin.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Parametre Kartı */}
        <Card className="lg:col-span-1 border-none shadow-sm h-fit">
            <CardHeader className="bg-gray-50/50 border-b pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                    <Filter className="w-5 h-5 text-blue-600" />
                    Rapor Kriterleri
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
                <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setUseManualDates(!useManualDates)}>
                    <label className="text-sm font-medium text-gray-700 cursor-pointer">Manuel Tarih Aralığı</label>
                    <div className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ${useManualDates ? 'bg-blue-600' : 'bg-gray-300'}`}>
                        <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${useManualDates ? 'translate-x-4' : ''}`}></div>
                    </div>
                </div>

                {!useManualDates ? (
                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 block">Sprint Seçimi</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <select
                        value={selectedSprintId || ''}
                        onChange={(e) => setSelectedSprintId(e.target.value ? Number(e.target.value) : null)}
                        className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 pl-9 text-sm focus:border-blue-500 focus-visible:outline-none appearance-none"
                        >
                        <option value="">Bir sprint seçiniz</option>
                        {sprints.map((sprint) => (
                            <option key={sprint.id} value={sprint.id}>
                            {sprint.name} ({new Date(sprint.startDate).toLocaleDateString()} - {new Date(sprint.endDate).toLocaleDateString()})
                            </option>
                        ))}
                        </select>
                    </div>
                </div>
                ) : (
                <div className="space-y-4">
                    {/* Custom Calendar UI */}
                    <div className="border rounded-lg p-3 bg-white">
                        <div className="flex items-center justify-between mb-4 px-1">
                            <button onClick={() => setCurrentMonth(addMonths(currentMonth, -1))} className="p-1 hover:bg-gray-100 rounded-full"><ChevronLeft className="w-4 h-4" /></button>
                            <span className="font-semibold text-sm">{getMonthName(currentMonth)}</span>
                            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-gray-100 rounded-full rotate-180"><ChevronLeft className="w-4 h-4" /></button>
                        </div>
                        <div className="grid grid-cols-7 mb-2 text-center text-[10px] font-semibold text-gray-400 uppercase">
                            {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => <div key={d}>{d}</div>)}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                            {calendarDays.map((day, i) => {
                                if (!day) return <div key={`empty-${i}`} />
                                
                                const isStart = startDate && isSameDay(day, startDate)
                                const isEnd = endDate && isSameDay(day, endDate)
                                const isInRange = startDate && endDate && isDateInRange(day, startDate, endDate)
                                const isSelected = isStart || isEnd || isInRange
                                const disabled = isWeekend(day)
                                
                                return (
                                    <button
                                        key={day.toISOString()}
                                        onClick={() => handleDateClick(day)}
                                        disabled={disabled}
                                        className={`
                                            h-8 w-full rounded-md flex items-center justify-center text-xs transition-all relative
                                            ${disabled ? 'text-gray-300 cursor-not-allowed' : 'hover:bg-blue-50'}
                                            ${isStart ? 'bg-blue-600 text-white hover:bg-blue-700 z-10' : ''}
                                            ${isEnd ? 'bg-blue-600 text-white hover:bg-blue-700 z-10' : ''}
                                            ${isInRange && !isStart && !isEnd ? 'bg-blue-100 text-blue-700' : ''}
                                            ${!isSelected && !disabled ? 'text-gray-700' : ''}
                                        `}
                                    >
                                        {day.getDate()}
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Selected Date Range Display */}
                    <div className="space-y-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
                         <div>
                            <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">Başlangıç</label>
                            <div className="text-sm font-medium text-gray-900 bg-white p-2 rounded border border-gray-200 flex items-center gap-2">
                                <CalendarIcon className="w-4 h-4 text-blue-500" />
                                {startDate ? formatDateTR(startDate) : <span className="text-gray-400">Seçilmedi</span>}
                            </div>
                         </div>
                         <div>
                            <label className="text-xs font-semibold text-gray-500 uppercase block mb-1">Bitiş</label>
                            <div className="text-sm font-medium text-gray-900 bg-white p-2 rounded border border-gray-200 flex items-center gap-2">
                                <CalendarIcon className="w-4 h-4 text-blue-500" />
                                {endDate ? formatDateTR(endDate) : <span className="text-gray-400">Seçilmedi</span>}
                            </div>
                         </div>
                    </div>
                </div>
                )}

                {error && (
                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{error}</span>
                    </div>
                )}

                <div className="flex flex-col gap-3 pt-2">
                <Button onClick={handleGenerateReport} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20">
                    {loading ? (
                         <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Analiz Ediliyor...
                         </>
                    ) : (
                        <>
                            <FileBarChart className="w-4 h-4 mr-2" />
                            Raporu Oluştur
                        </>
                    )}
                </Button>
                <Button onClick={handleExport} disabled={exporting || loading || !report} variant="outline" className="w-full bg-white">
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

        {/* Sonuç Alanı */}
        <div className="lg:col-span-2 space-y-6">
            {!report ? (
                <Card className="border-none shadow-sm h-full flex flex-col items-center justify-center p-12 text-center text-gray-500 bg-gray-50/50 border-2 border-dashed border-gray-100 min-h-[400px]">
                     <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                        <FileBarChart className="w-8 h-8 text-blue-200" />
                     </div>
                     <h3 className="text-lg font-medium text-gray-900">Rapor Bekleniyor</h3>
                     <p className="max-w-xs mx-auto mt-2">Sol taraftaki panelden bir sprint seçin veya tarih aralığı girerek raporu oluşturun.</p>
                </Card>
            ) : (
                <>
                {/* Özet Kartı */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Card className="border-none shadow-sm bg-gradient-to-br from-red-50 to-white border-l-4 border-l-red-500">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-red-100 rounded-xl text-red-600">
                                    <AlertTriangle size={24} />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-500">Toplam Kapasite Kaybı</p>
                                    <h3 className="text-2xl font-bold text-gray-900 mt-1">{report.totalLossHours} Saat</h3>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="border-none shadow-sm bg-white border-l-4 border-l-orange-500">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-orange-100 rounded-xl text-orange-600">
                                    <Clock size={24} />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-500">Çakışan İzin Kaydı</p>
                                    <h3 className="text-2xl font-bold text-gray-900 mt-1">{report.overlappingLeaves.length} Adet</h3>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Tablo */}
                <Card className="border-none shadow-sm overflow-hidden">
                    <CardHeader className="bg-gray-50/50 border-b flex flex-row items-center justify-between">
                        <CardTitle className="text-lg">Çakışan İzin Detayları</CardTitle>
                        <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded border">
                            {report.overlappingLeaves.length} kayıt bulundu
                        </span>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                                    <tr>
                                        <th className="px-6 py-4 font-medium">Çalışan</th>
                                        <th className="px-6 py-4 font-medium">İzin Türü</th>
                                        <th className="px-6 py-4 font-medium">Zaman Aralığı</th>
                                        <th className="px-6 py-4 font-medium text-right">Etki (Saat)</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {report.overlappingLeaves.map((leave, index) => (
                                    <tr key={index} className="bg-white hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4 font-medium text-gray-900">{leave.employeeFullName}</td>
                                        <td className="px-6 py-4 text-gray-600">{leave.leaveTypeName}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2 text-gray-600">
                                                <span className="text-xs font-medium">{formatDateTime(leave.leaveStartDate)}</span>
                                                <ArrowRight className="w-3 h-3 text-gray-400" />
                                                <span className="text-xs font-medium">{formatDateTime(leave.leaveEndDate)}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-600">
                                                -{leave.overlappingHours}s
                                            </span>
                                        </td>
                                    </tr>
                                    ))}
                                </tbody>
                            </table>
                            {report.overlappingLeaves.length === 0 && (
                                <div className="p-8 text-center text-gray-500">
                                    <p>Seçilen dönemde herhangi bir çakışma bulunamadı.</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
                </>
            )}
        </div>
      </div>
    </div>
  )
}
