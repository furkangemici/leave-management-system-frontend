import { useEffect, useState } from 'react'
import { getMyLeaveBalances, getMyProfile } from '../services/api/employees.ts'
import { getMyLeaveRequests } from '../services/api/leaves.ts'
import { getUpcomingHolidays, getPublicHolidaysByYear } from '../services/api/publicHolidays.ts'
import type { LeaveBalanceResponse, LeaveRequestResponse, PublicHolidayResponse } from '../types/leaves.ts'
import type { UserResponse } from '../types/user.ts'
import { Card, CardContent } from '../components/ui/card.tsx'
import { Calendar, Clock, TrendingUp, Plane, Heart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const statusMap: Record<string, string> = {
  PENDING_APPROVAL: 'Onay Bekliyor',
  APPROVED_HR: 'İK Onaylandı',
  APPROVED_MANAGER: 'Yönetici Onaylandı',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
  CANCELLED: 'İptal Edildi',
}

const statusColors: Record<string, string> = {
  PENDING_APPROVAL: 'bg-orange-100 text-orange-700 border-orange-200',
  APPROVED_HR: 'bg-blue-100 text-blue-700 border-blue-200',
  APPROVED_MANAGER: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  APPROVED: 'bg-green-100 text-green-700 border-green-200',
  REJECTED: 'bg-red-100 text-red-700 border-red-200',
  CANCELLED: 'bg-gray-100 text-gray-700 border-gray-200',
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
  return statusMap[status] || status
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<UserResponse | null>(null)
  const [balances, setBalances] = useState<LeaveBalanceResponse[] | null>(null)
  const [recentRequests, setRecentRequests] = useState<LeaveRequestResponse[]>([])
  const [upcomingHolidays, setUpcomingHolidays] = useState<PublicHolidayResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth())
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [calendarHolidays, setCalendarHolidays] = useState<PublicHolidayResponse[]>([])

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const [p, b, r, h] = await Promise.all([
          getMyProfile(),
          getMyLeaveBalances(),
          getMyLeaveRequests(),
          getUpcomingHolidays()
        ])
        if (!mounted) return
        setProfile(p)
        setBalances(b)
        setRecentRequests(r) 
        setUpcomingHolidays(h)
      } catch (e: any) {
        setError(e.message || 'Veriler yüklenemedi')
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  // Sayfa görünür olduğunda verileri yenile
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Sayfa görünür hale geldiğinde verileri yenile
        async function refresh() {
          try {
            const [b, r] = await Promise.all([
              getMyLeaveBalances(),
              getMyLeaveRequests()
            ])
            setBalances(b)
            setRecentRequests(r)
          } catch (e) {
            console.error('Veri yenileme hatası:', e)
          }
        }
        refresh()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  // Yıl değiştiğinde o yılın tatillerini çek
  useEffect(() => {
    let mounted = true
    async function loadYearHolidays() {
      try {
        const holidays = await getPublicHolidaysByYear(currentYear)
        if (mounted) {
          setCalendarHolidays(holidays)
        }
      } catch (e) {
        console.error('Yıllık tatil bilgisi yüklenemedi', e)
      }
    }
    loadYearHolidays()
    return () => { mounted = false }
  }, [currentYear])

  const handlePreviousMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(currentYear - 1)
    } else {
      setCurrentMonth(currentMonth - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(currentYear + 1)
    } else {
      setCurrentMonth(currentMonth + 1)
    }
  }

  const getTodayDate = () => {
    const today = new Date()
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }
    return today.toLocaleDateString('tr-TR', options)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Yükleniyor...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-600">{error}</div>
      </div>
    )
  }

  // Get main leave balance (usually annual leave)
  const mainBalance = balances?.[0]
  const usedDays = mainBalance ? (mainBalance.totalDays || 0) - (mainBalance.remainingDays || 0) : 0

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Hoşgeldin, {profile?.firstName}
          </h1>
          <p className="text-gray-500 mt-1">{getTodayDate()}</p>
        </div>
        <button
          onClick={() => navigate('/leave-requests')}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium shadow-sm transition-colors flex items-center gap-2"
        >
          <Calendar size={20} />
          Yeni İzin Talebi
        </button>
      </div>

      {/* Stats Cards - Full Width */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Remaining Leave Days */}
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-blue-600 mb-2">
                  <Calendar size={20} />
                  <span className="text-sm font-medium">KALAN İZİN</span>
                </div>
                <div className="text-4xl font-bold text-blue-900">
                  {mainBalance?.remainingDays || 0}
                </div>
                <div className="text-sm text-blue-700 mt-1">Gün</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Used Leave Days */}
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-purple-600 mb-2">
                  <Clock size={20} />
                  <span className="text-sm font-medium">KULLANILAN</span>
                </div>
                <div className="text-4xl font-bold text-purple-900">
                  {usedDays}
                </div>
                <div className="text-sm text-purple-700 mt-1">Gün</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Total Annual Leave */}
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-green-600 mb-2">
                  <TrendingUp size={20} />
                  <span className="text-sm font-medium">YILLIK HAK</span>
                </div>
                <div className="text-4xl font-bold text-green-900">
                  {mainBalance?.totalDays || 0}
                </div>
                <div className="text-sm text-green-700 mt-1">Gün</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Calendar and Holidays Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Leave Calendar */}
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Calendar size={20} />
            İzin Takvimim
          </h2>
          <Card>
            <CardContent className="pt-6">
              {(() => {
                const today = new Date()
                const firstDay = new Date(currentYear, currentMonth, 1)
                const lastDay = new Date(currentYear, currentMonth + 1, 0)
                const daysInMonth = lastDay.getDate()
                const startingDayOfWeek = firstDay.getDay()
                
                // Tarih kontrol fonksiyonu
                const getDateInfo = (day: number) => {
                  const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                  
                  // Lokal tarih formatı (timezone kayması önlenir)
                  const toLocalDateStr = (date: string | Date) => {
                    const d = new Date(date)
                    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                  }
                  
                  // İzin kontrolü (sadece aktif izinler: onaylı veya bekleyen)
                  const leave = recentRequests.find(l => {
                    // İptal edilen ve reddedilen izinleri gösterme
                    if (l.status === 'CANCELLED' || l.status === 'REJECTED') return false
                    
                    const start = toLocalDateStr(l.startDate)
                    const end = toLocalDateStr(l.endDate)
                    return dateStr >= start && dateStr <= end
                  })
                  
                  // Resmi tatil kontrolü
                  const holiday = calendarHolidays.find(h => {
                    const start = toLocalDateStr(h.startDate)
                    const end = toLocalDateStr(h.endDate)
                    return dateStr >= start && dateStr <= end
                  })
                  
                  return { leave, holiday }
                }
                
                const days = []
                const dayNames = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
                
                // Boş günler
                for (let i = 0; i < (startingDayOfWeek === 0 ? 6 : startingDayOfWeek - 1); i++) {
                  days.push(<div key={`empty-${i}`} className="h-24 bg-gray-50/30 rounded-lg" />)
                }
                
                // Ayın günleri
                for (let day = 1; day <= daysInMonth; day++) {
                  const { leave, holiday } = getDateInfo(day)
                  const isToday = day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear()
                  
                  let bgColor = ''
                  let textColor = 'text-gray-700'
                  let title = ''
                  
                  if (holiday) {
                    bgColor = 'bg-orange-50 border-orange-200'
                    textColor = 'text-orange-700 font-medium'
                    title = holiday.name.replace(/\s*\d{4}$/, '')
                  } else if (leave) {
                    title = leave.leaveTypeName
                    switch (leave.status) {
                      case 'APPROVED':
                        bgColor = 'bg-green-50 border-green-200'
                        textColor = 'text-green-700 font-medium'
                        break
                      case 'PENDING_APPROVAL':
                      case 'APPROVED_HR':
                      case 'APPROVED_MANAGER':
                        bgColor = 'bg-yellow-50 border-yellow-200'
                        textColor = 'text-yellow-700 font-medium'
                        break
                      case 'REJECTED':
                        bgColor = 'bg-red-50 border-red-200'
                        textColor = 'text-red-700 font-medium'
                        break
                      default:
                        bgColor = 'bg-gray-50 border-gray-200'
                        textColor = 'text-gray-700'
                    }
                  }
                  
                  if (isToday) {
                    bgColor += ' ring-2 ring-blue-500'
                  }
                  
                  days.push(
                    <div
                      key={day}
                      className={`h-24 flex flex-col items-start justify-between rounded-lg border p-1 ${bgColor} ${textColor} relative transition-all hover:shadow-md cursor-default`}
                      title={title}
                    >
                      <span className="text-sm font-semibold ml-1 mt-1">{day}</span>
                      {title && (
                        <span className="text-[10px] leading-tight w-full text-center px-0.5 mb-1 font-medium bg-white/50 rounded py-0.5 line-clamp-3">
                          {title}
                        </span>
                      )}
                    </div>
                  )
                }
                
                return (
                  <div>
                    {/* Ay başlığı ve navigasyon */}
                    <div className="flex items-center justify-between mb-4">
                      <button
                        onClick={handlePreviousMonth}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 hover:text-gray-900"
                        aria-label="Önceki ay"
                      >
                        ←
                      </button>
                      <h3 className="text-lg font-semibold capitalize">
                        {new Date(currentYear, currentMonth).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}
                      </h3>
                      <button
                        onClick={handleNextMonth}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 hover:text-gray-900"
                        aria-label="Sonraki ay"
                      >
                        →
                      </button>
                    </div>
                    
                    {/* Gün isimleri */}
                    <div className="grid grid-cols-7 gap-2 mb-2">
                      {dayNames.map(name => (
                        <div key={name} className="text-center text-sm font-medium text-gray-600">
                          {name}
                        </div>
                      ))}
                    </div>
                    
                    {/* Takvim günleri */}
                    <div className="grid grid-cols-7 gap-2">
                      {days}
                    </div>
                    
                    {/* Açıklama */}
                    <div className="mt-4 flex flex-wrap gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-orange-50 border border-orange-200 rounded"></div>
                        <span className="text-gray-600">Resmi Tatil</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-green-50 border border-green-200 rounded"></div>
                        <span className="text-gray-600">Onaylandı</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-yellow-50 border border-yellow-200 rounded"></div>
                        <span className="text-gray-600">Bekliyor</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-red-50 border border-red-200 rounded"></div>
                        <span className="text-gray-600">Reddedildi</span>
                      </div>
                    </div>
                  </div>
                )
              })()}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Holidays and Reminder */}
        <div className="lg:col-span-1 space-y-4">
          {/* Upcoming Holidays */}
          {upcomingHolidays.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Calendar size={20} />
                Yaklaşan Tatiller
              </h2>
              <div className="space-y-3">
                {upcomingHolidays.slice(0, 3).map((holiday) => {
                  const startDate = new Date(holiday.startDate)
                  const daysUntil = Math.ceil((startDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                  
                  return (
                    <Card key={holiday.id} className="bg-white border-gray-200 shadow-sm">
                      <CardContent className="pt-4 pb-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="font-medium text-gray-900 text-sm mb-1 bg-orange-50 inline-block px-2 py-0.5 rounded text-orange-700">
                              {holiday.name.replace(/\s*\d{4}$/, '')}
                            </div>
                            <div className="text-xs text-gray-500 mt-1 pl-1">
                              {startDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
                            </div>
                          </div>
                          <div className="text-right">
                            {daysUntil === 0 ? (
                              <div className="text-xs text-orange-600 font-bold bg-orange-50 px-2 py-1 rounded">Bugün!</div>
                            ) : daysUntil === 1 ? (
                              <div className="text-xs text-orange-600 font-medium bg-orange-50 px-2 py-1 rounded">Yarın</div>
                            ) : (
                              <div className="text-xs text-gray-500 font-medium">{daysUntil} gün</div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}

          {/* Upcoming Leaves */}
          <div>
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2 mt-2">
              <Plane size={20} className="text-blue-500" />
              Yaklaşan İzinlerim
            </h2>
            <div className="space-y-3">
              {recentRequests
                .filter(r => r.status === 'APPROVED' && new Date(r.startDate) > new Date())
                .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
                .slice(0, 3)
                .length === 0 ? (
                  <div className="text-sm text-gray-500 italic bg-gray-50 p-3 rounded-lg border border-gray-100">
                    Planlanmış izniniz bulunmuyor.
                  </div>
                ) : (
                  recentRequests
                  .filter(r => r.status === 'APPROVED' && new Date(r.startDate) > new Date())
                  .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
                  .slice(0, 3)
                  .map(request => {
                    const startDate = new Date(request.startDate)
                    const daysUntil = Math.ceil((startDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                    return (
                      <Card key={request.id} className="bg-white border-blue-100 shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="p-3">
                          <div className="flex justify-between items-center">
                            <div>
                               <div className="font-medium text-blue-900 text-sm">{request.leaveTypeName}</div>
                               <div className="text-xs text-gray-500 mt-0.5">
                                 {(() => {
                                   const isHourly = request.leaveTypeName.toLowerCase().includes('saatlik') || 
                                                  request.leaveTypeName.toLowerCase().includes('mazeret')
                                   
                                   const startDayStr = startDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
                                   
                                   if (isHourly) {
                                      const startTime = startDate.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
                                      const endTime = new Date(request.endDate).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
                                      return `${startDayStr} ${startTime} - ${endTime}`
                                   }

                                   const endDayStr = new Date(request.endDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
                                   return startDayStr === endDayStr ? startDayStr : `${startDayStr} - ${endDayStr}`
                                 })()}
                               </div>
                            </div>
                            <div className="text-right">
                               <div className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                                 {daysUntil <= 1 ? 'Yarın' : `${daysUntil} gün kaldı`}
                               </div>
                               <div className="text-[10px] text-gray-400 mt-1">
                                 {(() => {
                                      const isHourly = request.leaveTypeName.toLowerCase().includes('saatlik') || 
                                           request.leaveTypeName.toLowerCase().includes('mazeret')
                                      if (isHourly) return `${request.duration} Saat`
                                      const days = request.duration / 8
                                      return `${Number.isInteger(days) ? days : days.toFixed(1)} Gün`
                                 })()}
                               </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })
                )
              }
            </div>
          </div>

          {/* Year End Reminder */}
          <Card className="bg-white border-gray-200 border">
            <CardContent className="pt-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-2 text-gray-900">Yıl Sonu Hatırlatması</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Lütfen kalan izinlerinizi planlarken yıl sonunu göz önünde bulundurunuz.
                </p>
                <div className="bg-blue-50 rounded-lg p-3">
                  <div className="text-2xl font-bold text-blue-600">{mainBalance?.remainingDays || 0}</div>
                  <div className="text-xs text-blue-600/80 mt-1 font-medium">Kalan İzin Gününüz</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Leave Requests */}
      <div>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Calendar size={20} />
          Bekleyen Taleplerim
        </h2>
        <Card>
          <CardContent className="p-0">
            {recentRequests.filter(r => ['PENDING_APPROVAL', 'APPROVED_HR', 'APPROVED_MANAGER'].includes(r.status)).length === 0 ? (
              <div className="py-12 text-center">
                <Calendar size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">Bekleyen izin talebiniz yok.</p>
                <button
                  onClick={() => navigate('/leave-requests')}
                  className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                >
                  Yeni talep oluşturun →
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        İzin Tipi
                      </th>
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tarih Aralığı
                      </th>
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Süre
                      </th>
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Durum
                      </th>
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        İşlem
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {recentRequests
                      .filter(r => ['PENDING_APPROVAL', 'APPROVED_HR', 'APPROVED_MANAGER'].includes(r.status))
                      .map((request) => (
                      <tr key={request.id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            {request.leaveTypeName.toLowerCase().includes('yıllık') ? (
                              <Plane size={16} className="text-blue-500" />
                            ) : request.leaveTypeName.toLowerCase().includes('hastalık') ? (
                              <Heart size={16} className="text-red-500" />
                            ) : (
                              <Calendar size={16} className="text-gray-400" />
                            )}
                            <span className="font-medium text-gray-900">{request.leaveTypeName}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-600">
                          {new Date(request.startDate).toLocaleDateString('tr-TR')} - {new Date(request.endDate).toLocaleDateString('tr-TR')}
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-900 font-medium">
                          {(() => {
                            const isHourly = request.leaveTypeName.toLowerCase().includes('saatlik') || 
                                           request.leaveTypeName.toLowerCase().includes('mazeret')
                            if (isHourly) {
                              return `${request.duration} Saat`
                            }
                            const days = request.duration / 8
                            return `${Number.isInteger(days) ? days : days.toFixed(1)} Gün`
                          })()}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${statusColors[request.status] || 'bg-gray-100 text-gray-700'}`}>
                            {getStatusLabel(request.status, request.workflowNextApproverRole)}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <button
                            onClick={() => navigate('/leave-requests')}
                            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                          >
                            Görüntüle →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      
    </div>
  )
}
