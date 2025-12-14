import { useEffect, useState, useRef } from 'react'
import { getAllSprints, createSprint, updateSprint, deleteSprint, type CreateSprintRequest, type SprintResponse } from '../../services/api/sprints'
import { Card, CardContent } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { 
  Calendar as CalendarIcon, 
  Plus, 
  Edit2, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  Timer, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react'

// --- Date Helpers ---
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
const formatDateSimple = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('tr-TR')
}

const generateCalendarDays = (currDate: Date) => {
  const year = currDate.getFullYear()
  const month = currDate.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDayObj = new Date(year, month, 1)
  let startDay = firstDayObj.getDay() // 0=Sun, 1=Mon
  startDay = startDay === 0 ? 6 : startDay - 1
  
  const days: (Date | null)[] = []
  for (let i = 0; i < startDay; i++) days.push(null)
  for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i))
  return days
}

export default function SprintManagementPage() {
  const [sprints, setSprints] = useState<SprintResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  
  // Form & Calendar state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showCalendar, setShowCalendar] = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const calendarRef = useRef<HTMLDivElement>(null)

  const [formData, setFormData] = useState<CreateSprintRequest>({
    name: '',
    startDate: '',
    endDate: '',
    durationWeeks: 2
  })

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

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await getAllSprints()
      setSprints(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const calculateEndDate = (startDate: string, weeks: number): string => {
    if (!startDate) return ''
    const start = new Date(startDate)
    const end = new Date(start)
    end.setDate(end.getDate() + (weeks * 7) - 1)
    return end.toISOString().split('T')[0]
  }

  const handleDateSelect = (date: Date) => {
    // Adjust for timezone offset to avoid previous day issue on conversion
    const offset = date.getTimezoneOffset()
    const adjustedDate = new Date(date.getTime() - (offset*60*1000))
    const dateStr = adjustedDate.toISOString().split('T')[0]

    setFormData(prev => ({
      ...prev,
      startDate: dateStr,
      endDate: calculateEndDate(dateStr, prev.durationWeeks)
    }))
    setShowCalendar(false)
  }

  const handleDurationChange = (weeks: number) => {
    setFormData(prev => ({
      ...prev,
      durationWeeks: weeks,
      endDate: prev.startDate ? calculateEndDate(prev.startDate, weeks) : ''
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingId) {
        await updateSprint(editingId, formData)
      } else {
        await createSprint(formData)
      }
      setIsModalOpen(false)
      setEditingId(null)
      resetForm()
      await loadData()
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      startDate: '',
      endDate: '',
      durationWeeks: 2
    })
    setCurrentMonth(new Date())
  }

  const handleEdit = (sprint: SprintResponse) => {
    setEditingId(sprint.id)
    setFormData({
      name: sprint.name,
      startDate: sprint.startDate,
      endDate: sprint.endDate,
      durationWeeks: sprint.durationWeeks
    })
    if (sprint.startDate) {
        setCurrentMonth(new Date(sprint.startDate))
    }
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Bu sprint\'i silmek istediğinize emin misiniz?')) return
    try {
      await deleteSprint(id)
      setSprints(prevSprints => prevSprints.filter(sprint => sprint.id !== id))
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  // Filter sprints
  const filteredSprints = sprints.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Calcluate stats
  const activeSprint = sprints.find(s => {
    const now = new Date()
    const start = new Date(s.startDate)
    const end = new Date(s.endDate)
    return now >= start && now <= end
  })

  const stats = [
    {
        label: 'Toplam Sprint',
        value: sprints.length,
        icon: CalendarIcon,
        color: 'text-blue-600',
        bg: 'bg-blue-50'
    },
    {
        label: 'Aktif Sprint',
        value: activeSprint ? activeSprint.name : '-',
        icon: Timer,
        color: 'text-green-600',
        bg: 'bg-green-50'
    },
    {
        label: 'Varsayılan Süre',
        value: '2 Hafta',
        icon: CheckCircle2,
        color: 'text-purple-600',
        bg: 'bg-purple-50'
    }
  ]

  const calendarDays = generateCalendarDays(currentMonth)

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  )

  return (
    <div className="space-y-8 p-1">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Sprint Yönetimi</h1>
          <p className="text-gray-500 mt-1">Ekip çalışma periyotlarını planlayın ve izleyin.</p>
        </div>
        <Button onClick={() => {
          setEditingId(null)
          resetForm()
          setIsModalOpen(true)
        }} className="gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all active:scale-[0.98] rounded-xl">
          <Plus size={18} />
          Yeni Sprint Oluştur
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

      {/* Main Content */}
      <Card className="border-none shadow-sm overflow-hidden">
        <CardContent className="p-0">
            {/* Toolbar */}
            <div className="p-4 border-b bg-gray-50/50 flex flex-col sm:flex-row gap-4 justify-between items-center">
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <Input 
                        placeholder="Sprint adı ile ara..." 
                        className="pl-9 bg-white border-gray-200 rounded-xl"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="text-sm text-gray-500 font-medium">
                    Toplam {filteredSprints.length} kayıt
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 uppercase bg-gray-50 border-b">
                        <tr>
                            <th className="px-6 py-4 font-medium">Sprint Adı</th>
                            <th className="px-6 py-4 font-medium">Başlangıç</th>
                            <th className="px-6 py-4 font-medium">Bitiş</th>
                            <th className="px-6 py-4 font-medium">Süre</th>
                            <th className="px-6 py-4 font-medium">Departman</th>
                            <th className="px-6 py-4 font-medium text-right">İşlemler</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {filteredSprints.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                    <AlertCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                                    <p className="text-lg font-medium text-gray-900">Sonuç Bulunamadı</p>
                                    <p className="text-sm">Arama kriterlerinize uygun sprint bulunmuyor.</p>
                                </td>
                            </tr>
                        ) : (
                            filteredSprints.map((sprint) => (
                                <tr key={sprint.id} className="bg-white hover:bg-gray-50/50 transition-colors group">
                                    <td className="px-6 py-4 font-medium text-gray-900">{sprint.name}</td>
                                    <td className="px-6 py-4 text-gray-600">{formatDateSimple(sprint.startDate)}</td>
                                    <td className="px-6 py-4 text-gray-600">{formatDateSimple(sprint.endDate)}</td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                                            {sprint.durationWeeks} Hafta
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">{sprint.departmentName}</td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                onClick={() => handleEdit(sprint)}
                                                className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50 rounded-full"
                                            >
                                                <Edit2 size={16} />
                                            </Button>
                                            <Button 
                                                variant="ghost" 
                                                size="sm" 
                                                onClick={() => handleDelete(sprint.id)}
                                                className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 rounded-full"
                                            >
                                                <Trash2 size={16} />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </CardContent>
      </Card>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-md shadow-2xl rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b bg-gray-50/50 flex justify-between items-center">
                <h3 className="font-bold text-lg text-gray-900">
                    {editingId ? 'Sprint Düzenle' : 'Yeni Sprint Oluştur'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                    <span className="sr-only">Kapat</span>
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-sm font-semibold text-gray-700">Sprint Adı</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="örn: Sprint 2024-Q1"
                    className="h-10 rounded-xl bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-gray-700">Başlangıç Tarihi</label>
                        <div className="relative" ref={calendarRef}>
                            <button
                                type="button"
                                onClick={() => setShowCalendar(!showCalendar)}
                                className="w-full h-10 px-3 flex items-center justify-between bg-gray-50/50 border border-gray-200 rounded-xl text-sm text-gray-700 hover:bg-white hover:border-blue-400 transition-all focus:outline-none focus:ring-2 focus:ring-blue-100"
                            >
                                <span className={!formData.startDate ? 'text-gray-400' : ''}>
                                    {formData.startDate ? formatDateTR(new Date(formData.startDate)) : 'Tarih Seçin'}
                                </span>
                                <CalendarIcon size={16} className="text-gray-400" />
                            </button>
                            
                            {/* Custom Calendar Popover */}
                            {showCalendar && (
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
                                            const isSelected = formData.startDate && isSameDay(day, new Date(formData.startDate))
                                            const isToday = isSameDay(day, new Date())
                                            return (
                                                <button
                                                    key={i}
                                                    type="button"
                                                    onClick={() => handleDateSelect(day)}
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

                    <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-gray-700">Süre (Hafta)</label>
                        <Input
                            type="number"
                            min="1"
                            max="8"
                            value={formData.durationWeeks}
                            onChange={(e) => handleDurationChange(Number(e.target.value))}
                            required
                            className="h-10 rounded-xl bg-gray-50/50 border-gray-200 focus:bg-white transition-all text-center"
                        />
                    </div>
                </div>

                <div className="bg-blue-50 rounded-xl p-4 flex items-start gap-3 border border-blue-100">
                    <CalendarIcon className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="space-y-1">
                        <p className="text-sm font-medium text-blue-900">Otomatik Planlama</p>
                        <p className="text-xs text-blue-700 leading-relaxed">
                            Bitiş tarihi seçilen süreye göre otomatik hesaplanacaktır: <br/>
                            <span className="font-semibold block mt-1 text-blue-800">
                                {formData.endDate ? formatDateTR(new Date(formData.endDate)) : '-'}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="flex-1 h-11 rounded-xl">
                    İptal
                  </Button>
                  <Button type="submit" className="flex-1 h-11 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg shadow-blue-600/20">
                    {editingId ? 'Güncelle' : 'Sprint Oluştur'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
