import { useEffect, useState, useMemo, useRef } from 'react'
import { getManagerAllRequests, approveLeaveRequest, rejectLeaveRequest, downloadLeaveAttachment } from '../services/api/leaves'
import type { ManagerLeaveResponseDTO } from '../types/leaves'
import { Card, CardContent } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  CalendarDays, 
  Search, 
  Download, 
  Check, 
  X,
  Plane,
  FileText,
  Filter,
  Info,
  ChevronLeft,
  Calendar as CalendarIcon,
  Paperclip
} from 'lucide-react'
import { useAuthStore } from '../store/auth'

// --- Date Helpers ---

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

// Helper function to get status label based on workflow
const getStatusLabel = (status: string, nextApproverRole?: string | null): string => {
  if (status === 'PENDING_APPROVAL' && nextApproverRole) {
    switch (nextApproverRole) {
      case 'HR':
        return 'İK Onayı Bekliyor'
      case 'MANAGER':
        return 'Yönetici Onayı Bekliyor'
      case 'CEO':
        return 'Genel Müdür Onayı Bekliyor'
      default:
        return 'Onay Bekliyor'
    }
  }
  
  // For other statuses, return standard labels
  switch (status) {
    case 'APPROVED_HR':
      return 'İK Onayladı'
    case 'APPROVED_MANAGER':
      return 'Yönetici Onayladı'
    case 'APPROVED':
      return 'Onaylandı'
    case 'REJECTED':
      return 'Reddedildi'
    case 'CANCELLED':
      return 'İptal Edildi'
    default:
      return status
  }
}


export default function ManagerDashboard() {
  const [requests, setRequests] = useState<ManagerLeaveResponseDTO[]>([])
  const [selectedRequest, setSelectedRequest] = useState<ManagerLeaveResponseDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('PENDING_APPROVAL') 
  const [leaveTypeFilter, setLeaveTypeFilter] = useState<string>('ALL')
  
  // Custom Calendar State
  const [showCalendar, setShowCalendar] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [startDate, setStartDate] = useState<Date | null>(null)
  const [endDate, setEndDate] = useState<Date | null>(null)
  const calendarRef = useRef<HTMLDivElement>(null)
  
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set())
  
  // Get current user's roles and department
  const userRoles = useAuthStore((s) => s.roles)
  const userDepartment = useAuthStore((s) => s.departmentName)

  const loadRequests = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const data = await getManagerAllRequests()
      setRequests(data)
    } catch (e: any) {
      setError(e.message || 'Veriler yüklenemedi')
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests()
  }, [])

  // URL'den requestId parametresini kontrol et ve ilgili talebi aç
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requestId = params.get('requestId')
    
    if (requestId && requests.length > 0) {
      const request = requests.find(r => r.leaveRequestId === parseInt(requestId))
      if (request) {
        setSelectedRequest(request)
        // URL'den parametreyi temizle
        window.history.replaceState({}, '', window.location.pathname)
      }
    }
  }, [requests])

  // Close calendar when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
        if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
            setShowCalendar(false)
        }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
        document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [calendarRef])

  const handleApprove = async (id: number) => {
    if (!confirm('Bu izni onaylamak istediğinize emin misiniz?')) return
    
    setProcessingIds(prev => new Set(prev).add(id))
    try {
      await approveLeaveRequest(id)
      await loadRequests(true)
    } catch (e: any) {
      alert('Hata: ' + e.message)
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const handleReject = async (id: number) => {
    const reason = prompt('Reddetme nedeni:')
    if (reason === null) return

    setProcessingIds(prev => new Set(prev).add(id))
    try {
      await rejectLeaveRequest(id, reason)
      await loadRequests(true)
    } catch (e: any) {
      alert('Hata: ' + e.message)
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const handleDownloadAttachment = async (attachmentId: number, fileName: string) => {
    try {
      await downloadLeaveAttachment(attachmentId, fileName)
    } catch (e: any) {
      alert('Belge indirilemedi: ' + e.message)
    }
  }

  // Extract unique leave types for the dropdown
  const uniqueLeaveTypes = useMemo(() => {
    const types = new Set(requests.map(r => r.leaveTypeName))
    // Add explicitly requested types to ensure they appear even if not in current data
    types.add('Hastalık İzni')
    types.add('Ücretsiz İzin')
    return Array.from(types).sort()
  }, [requests])

  const filteredRequests = useMemo(() => {
    return requests.filter(req => {
      // 1. Search Query
      const searchMatch = req.employeeFullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          req.employeeDepartmentName?.toLowerCase().includes(searchQuery.toLowerCase())
      
      // 2. Status Filter (Controlled by Cards)
      let statusMatch = true
      if (statusFilter === 'PENDING_APPROVAL') {
          statusMatch = ['PENDING_APPROVAL', 'APPROVED_HR', 'APPROVED_MANAGER'].includes(req.currentStatus)
      } else if (statusFilter === 'APPROVED') {
          statusMatch = req.currentStatus === 'APPROVED'
      } else if (statusFilter === 'REJECTED') {
          statusMatch = ['REJECTED', 'CANCELLED'].includes(req.currentStatus)
      } else if (statusFilter === 'ON_LEAVE_NOW') {
          const now = new Date()
          const start = new Date(req.startDate)
          const end = new Date(req.endDate)
          statusMatch = req.currentStatus === 'APPROVED' && start <= now && end >= now
      } else if (statusFilter === 'ALL') {
          statusMatch = true
      }

      // 3. Leave Type Filter
      const typeMatch = leaveTypeFilter === 'ALL' || req.leaveTypeName === leaveTypeFilter

      // 4. Date Range Filter
      let dateMatch = true
      if (startDate || endDate) {
          const reqStart = new Date(req.startDate)
          const reqEnd = new Date(req.endDate)
          
          if (startDate) {
              // Normalize start date to beginning of day
              const filterStart = new Date(startDate)
              filterStart.setHours(0,0,0,0)
              
              // Overlap logic: Req End Date must be after or on Filter Start
              if (reqEnd < filterStart) dateMatch = false
          }
          if (endDate && dateMatch) {
              // Normalize end date to end of day
              const filterEnd = new Date(endDate)
              filterEnd.setHours(23,59,59,999)
              
              // Overlap logic: Req Start Date must be before or on Filter End
              if (reqStart > filterEnd) dateMatch = false
          }
      }
      
      return searchMatch && statusMatch && typeMatch && dateMatch
    })
  }, [requests, searchQuery, statusFilter, leaveTypeFilter, startDate, endDate])

  // Stats Calculation (Global stats, not affected by filters)
  const stats = useMemo(() => {
    const pendingCount = requests.filter(r => ['PENDING_APPROVAL', 'APPROVED_HR', 'APPROVED_MANAGER'].includes(r.currentStatus)).length
    const approvedCount = requests.filter(r => r.currentStatus === 'APPROVED').length
    const rejectedCount = requests.filter(r => r.currentStatus === 'REJECTED' || r.currentStatus === 'CANCELLED').length
    
    const now = new Date()
    const onLeaveCount = requests.filter(r => {
        if (r.currentStatus !== 'APPROVED') return false
        const start = new Date(r.startDate)
        const end = new Date(r.endDate)
        return start <= now && end >= now
    }).length

    return [
      { 
          id: 'PENDING_APPROVAL',
          label: 'Bekleyen', 
          value: pendingCount, 
          sub: 'İşlem bekleyen talepler', 
          icon: Clock, 
          color: 'text-orange-500', 
          bg: 'bg-orange-50',
          borderColor: 'border-orange-200' 
      },
      { 
          id: 'APPROVED',
          label: 'Onaylanan', 
          value: approvedCount, 
          sub: 'Toplam onaylanmış', 
          icon: CheckCircle2, 
          color: 'text-green-500', 
          bg: 'bg-green-50',
          borderColor: 'border-green-200'
      },
      { 
          id: 'ON_LEAVE_NOW',
          label: 'İzinli', 
          value: onLeaveCount, 
          sub: 'Şu an izinli', 
          icon: Plane, 
          color: 'text-blue-500', 
          bg: 'bg-blue-50',
          borderColor: 'border-blue-200' 
      },
      { 
          id: 'REJECTED',
          label: 'Reddedilen', 
          value: rejectedCount, 
          sub: 'Reddedilen/İptal', 
          icon: XCircle, 
          color: 'text-red-500', 
          bg: 'bg-red-50',
          borderColor: 'border-red-200' 
      },
    ]
  }, [requests])

  const handleExport = () => {
    try {
        const dataToExport = filteredRequests.map(r => ({
            'ID': r.leaveRequestId,
            'Personel': r.employeeFullName,
            'Departman': r.employeeDepartmentName,
            'İzin Türü': r.leaveTypeName,
            'Başlangıç': new Date(r.startDate).toLocaleDateString(),
            'Bitiş': new Date(r.endDate).toLocaleDateString(),
            'Süre (Saat)': r.duration,
            'Durum': r.currentStatus,
            'Onaylayan Rol': r.workflowNextApproverRole || '-'
        }))
        
        const worksheet = XLSX.utils.json_to_sheet(dataToExport)
        const workbook = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(workbook, worksheet, "İzin Listesi")
        
        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
        
        const data = new Blob([excelBuffer], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'})
        saveAs(data, `izin_listesi_${new Date().toLocaleDateString()}.xlsx`)
    } catch (error) {
        console.error("Export error:", error)
        alert('Dışa aktarma sırasında bir hata oluştu.')
    }
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2)
  }

  const getDurationText = (req: ManagerLeaveResponseDTO) => {
    const isHourly = req.leaveTypeName.toLowerCase().includes('saat') || 
                     req.leaveTypeName.toLowerCase().includes('mazeret')
    if (isHourly) return `${req.duration} Saat`
    const days = req.duration / 8
    return `${Number.isInteger(days) ? days : days.toFixed(1)} Gün`
  }
  
  // Check if current user can approve this request
  const canUserApprove = (req: ManagerLeaveResponseDTO) => {
    if (!req.workflowNextApproverRole) return false
    
    // Check if user has the required role
    const hasRequiredRole = userRoles?.includes(req.workflowNextApproverRole) || false
    if (!hasRequiredRole) return false
    
    // Special check for MANAGER leave requests
    // If the request is from a MANAGER, only CEO can approve it
    // HR and the manager themselves should not see approve/reject buttons
    const isManagerRequest = req.employeeRoles?.includes('MANAGER') || false
    if (isManagerRequest) {
      // Only CEO can approve manager leave requests
      const isCEO = userRoles?.includes('CEO') || false
      return isCEO
    }
    
    // Special check for HR department leave requests
    // If the request is from HR department and current user has HR role,
    // only allow approval if user is the HR Manager (has MANAGER role and is in HR department)
    const isHRDepartmentRequest = req.employeeDepartmentName === 'İnsan Kaynakları'
    const currentUserHasHRRole = userRoles?.includes('HR') || false
    
    if (isHRDepartmentRequest && currentUserHasHRRole) {
      // Check if user is HR Manager (has MANAGER role AND is in HR department)
      const isHRManager = (userRoles?.includes('MANAGER') || false) && userDepartment === 'İnsan Kaynakları'
      return isHRManager
    }
    
    return true
  }

  const getLeaveTypeColor = (type: string) => {
    const t = type.toLowerCase()
    if (t.includes('yıllık')) return 'bg-blue-100 text-blue-700'
    if (t.includes('hastalık')) return 'bg-purple-100 text-purple-700'
    if (t.includes('mazeret')) return 'bg-gray-100 text-gray-700'
    return 'bg-blue-50 text-blue-600'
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

  const calendarDays = generateCalendarDays(currentMonth)

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  )

  if (error) return (
    <div className="p-4 bg-red-50 text-red-700 rounded-lg flex items-center gap-2">
        <XCircle size={20} />
        <p>{error}</p>
    </div>
  )

  return (
    <div className="space-y-8 p-1">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">İzin Yönetimi</h1>
          <p className="text-gray-500 mt-1">Bekleyen izin taleplerini inceleyin ve yanıtlayın.</p>
        </div>
        <div className="flex gap-3">
            <Button onClick={handleExport} variant="outline" className="gap-2 bg-white">
                <Download size={16} /> Dışa Aktar
            </Button>
            {/* <Button className="gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
                <Plus size={16} /> Yeni Talep
            </Button> */}
        </div>
      </div>

      {/* Stats Cards (Interactive) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
            const isActive = statusFilter === stat.id
            return (
              <div 
                key={stat.id} 
                onClick={() => setStatusFilter(stat.id)}
                className={`
                    relative overflow-hidden rounded-xl border p-6 shadow-sm transition-all cursor-pointer
                    ${isActive ? `ring-2 ring-offset-2 ring-blue-500 ${stat.bg}` : 'bg-white hover:bg-gray-50/50 hover:shadow-md'}
                `}
              >
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                            <h3 className="text-3xl font-bold mt-2 text-gray-900">{stat.value}</h3>
                            <p className="text-xs text-gray-400 mt-1">{stat.sub}</p>
                        </div>
                        <div className={`p-3 rounded-xl ${stat.bg} ${stat.color}`}>
                            <stat.icon size={24} />
                        </div>
                    </div>
              </div>
            )
        })}
      </div>

      {/* Filter Bar */}
      <Card className="border-none shadow-sm z-10 relative">
        <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Search */}
                <div className="md:col-span-5 relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <Input 
                        placeholder="Personel ismi veya departman..." 
                        className="pl-9 bg-gray-50/50 border-gray-200"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Leave Type Filter (Replaces Status Filter) */}
                <div className="md:col-span-3">
                    <div className="relative">
                        <Filter className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <select 
                            className="flex h-10 w-full rounded-md border border-gray-200 bg-gray-50/50 px-3 py-2 pl-9 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            value={leaveTypeFilter}
                            onChange={(e) => setLeaveTypeFilter(e.target.value)}
                        >
                            <option value="ALL">Tüm İzin Türleri</option>
                            {uniqueLeaveTypes.map(type => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Date Range Picker (Custom Calendar) */}
                <div className="md:col-span-4 relative" ref={calendarRef}>
                    <button 
                        onClick={() => setShowCalendar(!showCalendar)}
                        className="flex items-center justify-between w-full border border-gray-200 rounded-md bg-gray-50/50 h-10 px-3 shadow-sm hover:bg-white transition-colors text-sm text-gray-700"
                    >
                        <div className="flex items-center gap-2 overflow-hidden">
                            <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" />
                            <span className="truncate">
                                {startDate ? formatDateTR(startDate) : 'Başlangıç'} 
                                <span className="mx-2 text-gray-400">→</span>
                                {endDate ? formatDateTR(endDate) : 'Bitiş'}
                            </span>
                        </div>
                    </button>

                    {showCalendar && (
                        <div className="absolute right-0 top-12 z-50 bg-white border border-gray-200 rounded-lg shadow-xl p-4 w-[320px]">
                            <div className="flex items-center justify-between mb-4 px-1">
                                <button onClick={() => setCurrentMonth(addMonths(currentMonth, -1))} className="p-1 hover:bg-gray-100 rounded-full"><ChevronLeft className="w-5 h-5" /></button>
                                <span className="font-semibold text-sm">{getMonthName(currentMonth)}</span>
                                <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-gray-100 rounded-full rotate-180"><ChevronLeft className="w-5 h-5" /></button>
                            </div>
                            <div className="grid grid-cols-7 mb-2 text-center text-xs font-semibold text-gray-400 uppercase">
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
                                                h-9 w-full rounded-md flex items-center justify-center text-xs transition-all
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
                            <div className="mt-4 pt-3 border-t flex justify-between items-center text-xs">
                                <button 
                                    onClick={() => { setStartDate(null); setEndDate(null); }}
                                    className="text-red-500 hover:text-red-700 font-medium"
                                >
                                    Temizle
                                </button>
                                <button 
                                    onClick={() => setShowCalendar(false)}
                                    className="bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-700"
                                >
                                    Tamam
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </CardContent>
      </Card>

      {/* Main Table */}
      <Card className="border-none shadow-sm overflow-hidden z-0">
        <div className="overflow-x-auto min-h-[400px]">
            <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                    <tr>
                        <th className="px-6 py-4 font-medium">Personel</th>
                        <th className="px-6 py-4 font-medium">İzin Türü</th>
                        <th className="px-6 py-4 font-medium">Tarihler</th>
                        <th className="px-6 py-4 font-medium">Süre</th>
                        <th className="px-6 py-4 font-medium">Durum</th>
                        <th className="px-6 py-4 font-medium text-right">İşlemler</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {filteredRequests.length === 0 ? (
                        <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                <FileText className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                                <p className="text-lg font-medium text-gray-900">Talep Bulunamadı</p>
                                <p className="text-sm">Seçilen kriterlere uygun izin talebi bulunmuyor.</p>
                            </td>
                        </tr>
                    ) : (
                        filteredRequests.map((req) => (
                            <tr key={req.leaveRequestId} className="bg-white hover:bg-gray-50/50 transition-colors group">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-sm ring-2 ring-white shadow-sm">
                                            {getInitials(req.employeeFullName)}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <div className="font-semibold text-gray-900">{req.employeeFullName}</div>
                                                {req.attachments && req.attachments.length > 0 && (
                                                    <div className="group/attach relative">
                                                        <Paperclip className="w-4 h-4 text-green-600" />
                                                        <div className="absolute left-0 bottom-full mb-2 hidden group-hover/attach:block z-50 whitespace-nowrap p-2 bg-gray-900 text-white text-xs rounded shadow-xl">
                                                            {req.attachments.length} belge yüklendi
                                                            <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                                        </div>
                                                    </div>
                                                )}
                                                {req.reason && (
                                                    <div className="group relative">
                                                        <FileText className="w-4 h-4 text-blue-500 cursor-help" />
                                                        <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 w-64 p-3 bg-gray-900 text-white text-xs rounded-lg shadow-xl">
                                                            <div className="font-semibold mb-1">Açıklama:</div>
                                                            <div className="text-gray-200">{req.reason}</div>
                                                            <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="text-xs text-gray-500">{req.employeeDepartmentName}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getLeaveTypeColor(req.leaveTypeName)}`}>
                                        {req.leaveTypeName}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col text-gray-600">
                                        <span className="flex items-center gap-1.5 font-medium text-gray-900">
                                            <CalendarDays size={14} className="text-gray-400" />
                                            {new Date(req.startDate).toLocaleDateString()}
                                        </span>
                                        <span className="text-xs pl-5 text-gray-400">
                                            {new Date(req.endDate).toLocaleDateString()}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="font-bold text-gray-900">{getDurationText(req)}</span>
                                </td>
                                <td className="px-6 py-4">
                                    {req.currentStatus === 'PENDING_APPROVAL' ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 text-orange-600 text-xs font-medium">
                                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse"></span>
                                            {getStatusLabel(req.currentStatus, req.workflowNextApproverRole)}
                                        </span>
                                    ) : req.currentStatus === 'APPROVED_HR' ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-medium">
                                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                                            {getStatusLabel(req.currentStatus, req.workflowNextApproverRole)}
                                        </span>
                                    ) : req.currentStatus === 'APPROVED_MANAGER' ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-medium">
                                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                                            {getStatusLabel(req.currentStatus, req.workflowNextApproverRole)}
                                        </span>
                                    ) : req.currentStatus === 'APPROVED' ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-600 text-xs font-medium">
                                            {getStatusLabel(req.currentStatus, req.workflowNextApproverRole)}
                                        </span>
                                    ) : req.currentStatus === 'REJECTED' ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-xs font-medium">
                                            {getStatusLabel(req.currentStatus, req.workflowNextApproverRole)}
                                        </span>
                                    ) : req.currentStatus === 'CANCELLED' ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-50 text-gray-600 text-xs font-medium">
                                            {getStatusLabel(req.currentStatus, req.workflowNextApproverRole)}
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-50 text-gray-600 text-xs font-medium">
                                            {req.currentStatus}
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <Button 
                                        size="sm" 
                                        variant="ghost" 
                                        className="h-8 w-8 p-0 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full"
                                        onClick={() => setSelectedRequest(req)}
                                        title="Geçmiş"
                                    >
                                        <Info size={18} />
                                    </Button>
                                    
                                    {/* Show approve/reject buttons if user can approve */}
                                    {['PENDING_APPROVAL', 'APPROVED_HR', 'APPROVED_MANAGER'].includes(req.currentStatus) && canUserApprove(req) && !processingIds.has(req.leaveRequestId) && (
                                        <div className="flex items-center justify-end gap-2" title={`${req.workflowNextApproverRole} rolüyle onay bekleniyor`}>
                                            <Button 
                                                size="sm" 
                                                variant="ghost" 
                                                className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full"
                                                onClick={() => handleReject(req.leaveRequestId)}
                                                title="Reddet"
                                            >
                                                <X size={18} />
                                            </Button>
                                            <Button 
                                                size="sm" 
                                                className="h-8 w-8 p-0 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-sm hover:shadow"
                                                onClick={() => handleApprove(req.leaveRequestId)}
                                                title="Onayla"
                                            >
                                                <Check size={18} />
                                            </Button>
                                        </div>
                                    )}
                                    {processingIds.has(req.leaveRequestId) && (
                                        <div className="flex items-center justify-end">
                                             <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
        
        {/* Pagination (Mock UI) */}
        <div className="p-4 border-t bg-gray-50/50 flex items-center justify-between text-xs text-gray-500">
            <span>Toplam {filteredRequests.length} talepten {filteredRequests.length > 0 ? '1-'+filteredRequests.length : '0'} arası gösteriliyor</span>
            <div className="flex bg-white rounded-md shadow-sm border">
                <button className="px-3 py-1 border-r hover:bg-gray-50 disabled:opacity-50" disabled>Previous</button>
                <button className="px-3 py-1 bg-blue-50 text-blue-600 font-medium">1</button>
                <button className="px-3 py-1 border-l hover:bg-gray-50">Next</button>
            </div>
        </div>
      {/* History Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh]">
                <div className="p-4 border-b flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h3 className="font-bold text-gray-900">Talep Geçmişi</h3>
                        <p className="text-xs text-gray-500">{selectedRequest.employeeFullName} - {selectedRequest.leaveTypeName}</p>
                    </div>
                    <button onClick={() => setSelectedRequest(null)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-0 overflow-y-auto">
                    {/* Talep Açıklaması */}
                    {selectedRequest.reason && (
                        <div className="p-4 bg-blue-50/30 border-b border-blue-100">
                            <div className="flex items-start gap-2">
                                <FileText className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                                <div className="flex-1">
                                    <h4 className="text-xs font-semibold text-blue-900 uppercase tracking-wider mb-1">Talep Açıklaması</h4>
                                    <p className="text-sm text-gray-700 leading-relaxed">{selectedRequest.reason}</p>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Yüklenen Belgeler */}
                    {selectedRequest.attachments && selectedRequest.attachments.length > 0 && (
                        <div className="p-4 bg-green-50/30 border-b border-green-100">
                            <div className="flex items-start gap-2">
                                <Paperclip className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                                <div className="flex-1">
                                    <h4 className="text-xs font-semibold text-green-900 uppercase tracking-wider mb-2">Yüklenen Belgeler</h4>
                                    <div className="space-y-2">
                                        {selectedRequest.attachments.map((attachment) => (
                                            <button
                                                key={attachment.id}
                                                onClick={() => handleDownloadAttachment(attachment.id, attachment.fileName)}
                                                className="flex items-center gap-2 p-2 bg-white rounded border border-green-200 hover:border-green-400 hover:bg-green-50 transition-colors group w-full text-left"
                                            >
                                                <FileText className="w-4 h-4 text-green-600" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-gray-900 truncate">{attachment.fileName}</p>
                                                    <p className="text-xs text-gray-500">
                                                        {new Date(attachment.uploadDate).toLocaleDateString('tr-TR')}
                                                    </p>
                                                </div>
                                                <Download className="w-4 h-4 text-green-600 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* Onay Geçmişi */}
                    {selectedRequest.approvalHistory && selectedRequest.approvalHistory.length > 0 ? (
                        <div className="divide-y divide-gray-100">
                            {selectedRequest.approvalHistory.map((history, index) => (
                                <div key={index} className="p-4 hover:bg-gray-50/50 transition-colors">
                                    <div className="flex justify-between items-start mb-1">
                                        <span className="font-medium text-sm text-gray-900">{history.approverFullName}</span>
                                        <span className="text-xs text-gray-500 flex items-center gap-1">
                                            <CalendarDays size={12} />
                                            {new Date(history.createdAt).toLocaleString('tr-TR')}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 mb-2">
                                        {(() => {
                                            switch (history.action) {
                                                case 'APPROVED': return <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">Onayladı</span>
                                                case 'APPROVED_HR': return <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">İK Onayladı</span>
                                                case 'APPROVED_MANAGER': return <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-medium">Yönetici Onayladı</span>
                                                case 'REJECTED': return <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-medium">Reddetti</span>
                                                case 'CANCELLED': return <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-medium">İptal Edildi</span>
                                                case 'PENDING_APPROVAL': return <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">Onaya Sundu</span>
                                                default: return <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-medium">{history.action}</span>
                                            }
                                        })()}
                                    </div>
                                    {history.comments && (
                                        <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded-md italic">
                                            "{history.comments}"
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 text-center text-gray-500">
                            <Clock className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                            <p>Henüz işlem geçmişi bulunmuyor.</p>
                        </div>
                    )}
                </div>
                <div className="p-4 border-t bg-gray-50/50 flex justify-end">
                    <Button variant="outline" size="sm" onClick={() => setSelectedRequest(null)}>Kapat</Button>
                </div>
            </div>
        </div>
      )}
      </Card>
    </div>
  )
}
