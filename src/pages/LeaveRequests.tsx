
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getMyLeaveRequests, cancelLeaveRequest, getTeamCalendar, getLeaveHistory } from '../services/api/leaves'
import type { LeaveRequestResponse, TeamLeaveResponseDTO, LeaveApprovalHistoryResponse } from '../types/leaves'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Info, Plus, Calendar as CalendarIcon, Search, Clock, CheckCircle2, XCircle, Ban, ArrowRight, User, Users } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

// Status Configuration
const statusConfig: Record<string, { label: string, color: string, icon: any }> = {
  PENDING_APPROVAL: { label: 'Onay Bekliyor', color: 'bg-yellow-100 text-yellow-700 ring-yellow-600/20', icon: Clock },
  APPROVED_HR: { label: 'İK Onayladı', color: 'bg-blue-50 text-blue-700 ring-blue-600/20', icon: CheckCircle2 },
  APPROVED_MANAGER: { label: 'Yönetici Onayladı', color: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20', icon: CheckCircle2 },
  APPROVED: { label: 'Onaylandı', color: 'bg-green-100 text-green-700 ring-green-600/20', icon: CheckCircle2 },
  REJECTED: { label: 'Reddedildi', color: 'bg-red-100 text-red-700 ring-red-600/10', icon: XCircle },
  CANCELLED: { label: 'İptal Edildi', color: 'bg-gray-100 text-gray-600 ring-gray-600/20', icon: Ban },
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
  return statusConfig[status]?.label || status
}

export default function LeaveRequestsPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<'my' | 'team'>('my')
  const [data, setData] = useState<LeaveRequestResponse[]>([])
  const [teamLeaves, setTeamLeaves] = useState<TeamLeaveResponseDTO[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  // Filters
  const [filterStatus, setFilterStatus] = useState<'WAITING' | 'UPCOMING' | 'PAST' | 'REJECTED'>('WAITING')
  
  // History Modal State
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [historyData, setHistoryData] = useState<LeaveApprovalHistoryResponse[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  const load = async () => {
    try {
      setLoading(true)
      const requests = await getMyLeaveRequests()
      setData(requests)
    } catch (e: any) {
      setError(e.message || 'Veriler alınamadı')
    } finally {
      setLoading(false)
    }
  }

  const loadTeam = async () => {
    try {
      setLoading(true)
      const res = await getTeamCalendar()
      setTeamLeaves(res)
    } catch (e: any) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'my') {
      load()
    } else {
      loadTeam()
    }
  }, [activeTab])

  // URL'den requestId parametresini kontrol et ve ilgili talebin geçmişini aç
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requestId = params.get('requestId')
    
    if (requestId && data.length > 0 && activeTab === 'my') {
      const id = parseInt(requestId)
      const request = data.find(r => r.id === id)
      if (request) {
        handleShowHistory(id)
        // URL'den parametreyi temizle
        window.history.replaceState({}, '', window.location.pathname)
      }
    }
  }, [data, activeTab])

  const handleCancel = async (id: number) => {
    if(!confirm('İzin talebini iptal etmek istediğinize emin misiniz?')) return
    try {
      await cancelLeaveRequest(id)
      await load()
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  const handleShowHistory = async (id: number) => {
    setIsHistoryModalOpen(true)
    setHistoryLoading(true)
    try {
      const data = await getLeaveHistory(id)
      setHistoryData(data)
    } catch (e) {
      console.error(e)
      setHistoryData([])
    } finally {
      setHistoryLoading(false)
    }
  }

  const filtered = useMemo(() => {
    let result = data
    const now = new Date()
    
    // Status Filter Logic
    if (filterStatus === 'WAITING') {
      result = result.filter(r => ['PENDING_APPROVAL', 'APPROVED_HR', 'APPROVED_MANAGER'].includes(r.status))
    } else if (filterStatus === 'UPCOMING') {
      result = result.filter(r => r.status === 'APPROVED' && new Date(r.endDate) >= now)
    } else if (filterStatus === 'PAST') {
      result = result.filter(r => r.status === 'APPROVED' && new Date(r.endDate) < now)
    } else if (filterStatus === 'REJECTED') {
      result = result.filter(r => ['REJECTED', 'CANCELLED'].includes(r.status))
    }

    if (!query) return result
    const q = query.toLowerCase()
    return result.filter((r) =>
      [r.leaveTypeName, r.status, r.reason ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [data, query, filterStatus])

  const filteredTeam = useMemo(() => {
    if (!query) return teamLeaves
    const q = query.toLowerCase()
    return teamLeaves.filter((r) =>
      [r.employeeFullName, r.leaveTypeName, r.departmentName]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [teamLeaves, query])

  const formatDuration = (r: LeaveRequestResponse) => {
    const isHourly = r.leaveTypeName.toLowerCase().includes('saatlik') || r.leaveTypeName.toLowerCase().includes('mazeret')
    if (isHourly) return `${r.duration} Saat`
    const days = r.duration / 8
    return `${Number.isInteger(days) ? days : days.toFixed(1)} Gün`
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">İzin Yönetimi</h1>
          <p className="text-sm text-gray-500 mt-1">İzin taleplerinizi yönetin ve ekip takvimini görüntüleyin.</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
           <div className="bg-gray-100 p-1 rounded-lg flex text-sm font-medium">
            <button 
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 ${activeTab === 'my' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              onClick={() => setActiveTab('my')}
            >
              <User size={16} />
              Taleplerim
            </button>
            <button 
              className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 ${activeTab === 'team' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              onClick={() => setActiveTab('team')}
            >
              <Users size={16} />
              Ekip Takvimi
            </button>
           </div>
           {activeTab === 'my' && (
             <Button onClick={() => navigate('/create-leave-request')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
               <Plus className="mr-2 h-4 w-4" /> Yeni Talep
             </Button>
           )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 text-red-900 border border-red-200 flex items-center gap-2">
            <XCircle size={20} />
            {error}
        </div>
      )}

      <Card className="border-none shadow-sm bg-white overflow-hidden">
        <CardHeader className="border-b bg-gray-50/50 pb-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <CardTitle className="text-lg font-medium text-gray-900 flex items-center gap-2">
                {activeTab === 'my' && (
                    <>
                    {filterStatus === 'WAITING' ? <Clock className="text-yellow-500" /> :
                     filterStatus === 'UPCOMING' ? <CalendarIcon className="text-blue-500" /> :
                     filterStatus === 'PAST' ? <CheckCircle2 className="text-green-500" /> :
                     <Ban className="text-red-500" />}
                    </>
                )}
                {activeTab === 'team' ? 'Ekip İzin Durumu' : 
                  filterStatus === 'WAITING' ? 'Onay Bekleyenler' :
                  filterStatus === 'UPCOMING' ? 'Planlanan İzinler' :
                  filterStatus === 'PAST' ? 'Geçmiş İzinler' :
                  'Reddedilen/İptal Edilenler'}
            </CardTitle>
            
            <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ara..."
                  className="pl-9 bg-white"
                />
            </div>
          </div>

          {activeTab === 'my' && (
            <div className="flex gap-2 mt-4 overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
              {[
                { id: 'WAITING', label: 'Onay Bekleyenler', color: 'yellow' },
                { id: 'UPCOMING', label: 'Onaylanan (Gelecek)', color: 'blue' },
                { id: 'PAST', label: 'Geçmiş', color: 'green' },
                { id: 'REJECTED', label: 'Reddedilenler', color: 'red' }
              ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setFilterStatus(tab.id as any)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap
                        ${filterStatus === tab.id 
                            ? `bg-${tab.color}-100 text-${tab.color}-800 ring-1 ring-${tab.color}-200` 
                            : 'text-gray-500 hover:bg-gray-100'}`}
                  >
                    {tab.label}
                  </button>
              ))}
            </div>
          )}
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
             <div className="flex flex-col items-center justify-center p-12 text-gray-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                <p>Yükleniyor...</p>
             </div>
          ) : activeTab === 'my' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                  <tr>
                    <th className="px-6 py-4 font-medium">İzin Türü</th>
                    <th className="px-6 py-4 font-medium">Tarih Aralığı</th>
                    <th className="px-6 py-4 font-medium">Süre</th>
                    <th className="px-6 py-4 font-medium">Durum</th>
                    <th className="px-6 py-4 font-medium text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.length === 0 ? (
                    <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500 bg-white">
                            <Clock className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                            <p className="text-lg font-medium text-gray-900">Kayıt Bulunamadı</p>
                            <p className="text-sm">Bu filtreye uygun izin talebiniz bulunmuyor.</p>
                        </td>
                    </tr>
                  ) : filtered.map((r) => {
                    const status = statusConfig[r.status] || { label: r.status, color: 'bg-gray-100', icon: Info }
                    const StatusIcon = status.icon
                    return (
                        <tr key={r.id} className="bg-white hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4">
                            <div className="font-medium text-gray-900">{r.leaveTypeName}</div>
                            {r.reason && <div className="text-xs text-gray-500 truncate max-w-[200px] mt-0.5">{r.reason}</div>}
                        </td>
                        <td className="px-6 py-4">
                            <div className="flex flex-col text-sm">
                                <span className="font-medium text-gray-700">
                                    {new Date(r.startDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
                                </span>
                                <span className="text-gray-400 text-xs flex items-center gap-1">
                                    <ArrowRight size={10} />
                                    {new Date(r.endDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                                </span>
                            </div>
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-600">
                            {formatDuration(r)}
                        </td>
                        <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ring-1 ring-inset ${status.color}`}>
                                <StatusIcon size={12} />
                                {getStatusLabel(r.status, r.workflowNextApproverRole)}
                            </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => handleShowHistory(r.id)} title="Geçmişi Görüntüle">
                                    <Info size={16} />
                                </Button>
                                {['PENDING_APPROVAL', 'APPROVED_HR', 'APPROVED_MANAGER'].includes(r.status) && (
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => handleCancel(r.id)} title="İptal Et">
                                        <Ban size={16} />
                                    </Button>
                                )}
                            </div>
                        </td>
                        </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                  <tr>
                    <th className="px-6 py-4 font-medium">Çalışan</th>
                    <th className="px-6 py-4 font-medium">Departman</th>
                    <th className="px-6 py-4 font-medium">İzin Türü</th>
                    <th className="px-6 py-4 font-medium">Tarih Aralığı</th>
                    <th className="px-6 py-4 font-medium">Toplam Süre</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredTeam.length === 0 ? (
                    <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500 bg-white">
                             <Users className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                            <p className="text-lg font-medium text-gray-900">Kayıt Bulunamadı</p>
                        </td>
                    </tr>
                  ) : filteredTeam.map((r, idx) => (
                    <tr key={idx} className="bg-white hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                                {r.employeeFullName.charAt(0)}
                            </div>
                            <div className="font-medium text-gray-900">{r.employeeFullName}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{r.departmentName}</td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded bg-gray-100 text-gray-700 text-xs font-medium">{r.leaveTypeName}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-700">
                             {new Date(r.startDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} - {new Date(r.endDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600 font-medium">{r.totalHours} Saat</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modern History Modal */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-5 border-b flex justify-between items-center bg-gray-50/80">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-gray-500" />
                İşlem Geçmişi
              </h2>
              <button 
                onClick={() => setIsHistoryModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-full transition-colors"
              >
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
                {historyLoading ? (
                <div className="flex justify-center py-8 text-blue-600">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-current"></div>
                </div>
                ) : historyData.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                    <Info className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                    <p>Henüz bir işlem kaydı yok.</p>
                </div>
                ) : (
                <div className="relative border-l-2 border-gray-100 ml-4 space-y-8 py-2">
                    {historyData.map((h, _) => {
                        const status = statusConfig[h.action] || { label: h.action, color: 'bg-gray-100 text-gray-600', icon: Info }
                        return (
                            <div key={h.id} className="relative pl-8">
                                <div className={`absolute -left-[9px] top-0 w-5 h-5 rounded-full border-4 border-white shadow-sm flex items-center justify-center
                                    ${h.action === 'APPROVED' ? 'bg-green-500' : 
                                    h.action === 'REJECTED' ? 'bg-red-500' : 
                                    h.action.includes('APPROVED_') ? 'bg-blue-500' : 'bg-yellow-400'}`} 
                                />
                                <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-start mb-1">
                                        <p className="font-semibold text-gray-900 text-sm">{h.approverFullName}</p>
                                        <span className="text-xs text-gray-400 whitespace-nowrap">
                                            {new Date(h.createdAt).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.color.replace('ring-1 ring-inset', '')}`}>
                                            {status.label}
                                        </span>
                                    </div>
                                    {h.comments && (
                                        <div className="text-sm bg-gray-50 p-2.5 rounded-md text-gray-600 italic border border-gray-100/50">
                                            "{h.comments}"
                                        </div>
                                    )}
                                </div>
                            </div>
                        )
                    })}
                </div>
                )}
            </div>
            
            <div className="p-4 border-t bg-gray-50/50 flex justify-end">
              <Button variant="outline" onClick={() => setIsHistoryModalOpen(false)}>Kapat</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
