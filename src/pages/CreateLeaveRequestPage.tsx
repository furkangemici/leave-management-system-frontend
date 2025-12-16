
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Calendar as CalendarIcon, Upload, X, Check, ArrowLeft, Clock, FileText, ChevronLeft } from 'lucide-react'
import { getAllLeaveTypes, createLeaveRequestMultipart } from '../services/api/leaves'
import { getMyLeaveBalances } from '../services/api/employees'
import type { LeaveTypeResponse, LeaveBalanceResponse } from '../types/leaves'


// --- Date Helpers (No External Dependency) ---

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

export default function CreateLeaveRequestPage() {
  const navigate = useNavigate()
  // const { toast } = useToast() // Removed
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [balances, setBalances] = useState<LeaveBalanceResponse[]>([])
  const [selectedType, setSelectedType] = useState<LeaveTypeResponse | null>(null)
  
  // Date State
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [startDate, setStartDate] = useState<Date | null>(null)
  const [endDate, setEndDate] = useState<Date | null>(null)
  
  // Hourly State
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')

  const [reason, setReason] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)

  const isHourly = selectedType?.name.toLowerCase().includes('saat') || selectedType?.name.toLowerCase().includes('mazeret')

  useEffect(() => {
    async function loadData() {
      try {
        const [typesData, balancesData] = await Promise.all([
          getAllLeaveTypes(),
          getMyLeaveBalances()
        ])
        setLeaveTypes(typesData) // remove active filter for debugging
        setBalances(balancesData)
        if (typesData.length > 0) setSelectedType(typesData[0])
      } catch (error) {
        console.error('Veri yüklenemedi', error)
      }
    }
    loadData()
  }, [])

  const handleDateClick = (day: Date) => {
    if (isHourly) {
      setStartDate(day)
      setEndDate(day)
      return
    }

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
        if (selectedFile.size > 5 * 1024 * 1024) { // 5MB limit
            setFileError('Dosya boyutu 5MB\'dan küçük olmalıdır.')
            setFile(null)
        } else {
            setFileError(null)
            setFile(selectedFile)
        }
    }
  }

  const handleStartTimeChange = (val: string) => {
    setStartTime(val)
    
    // Mazeret/Saatlik izin seçiliyse bitiş saatini otomatik +2 saat yap
    if (isHourly && val) {
        const [h, m] = val.split(':').map(Number)
        let endH = h + 2
        
        // Gün bitimini geçmesin (23:59 max) - İsteğe bağlı
        if (endH > 23) endH = 23
        
        const pad = (n: number) => n.toString().padStart(2, '0')
        setEndTime(`${pad(endH)}:${pad(m)}`)
    }
  }

  const handleSubmit = async () => {
    if (!selectedType || !startDate) return

    setLoading(true)
    try {
      let finalStartDate = new Date(startDate)
      let finalEndDate = endDate ? new Date(endDate) : new Date(startDate)

      if (isHourly) {
        const [startH, startM] = startTime.split(':').map(Number)
        const [endH, endM] = endTime.split(':').map(Number)
        
        finalStartDate.setHours(startH, startM, 0, 0)
        // End date is usually same day for hourly
        finalEndDate = new Date(startDate)
        finalEndDate.setHours(endH, endM, 0, 0)
      } else {
         // Günlük izinler için: Başlangıç 09:00, Bitiş 18:00
         // Bu sayede timezone kayması önlenir
         finalStartDate.setHours(9, 0, 0, 0)
         finalEndDate.setHours(18, 0, 0, 0)
      }

      // Format for Backend: ISO string without milliseconds
      // Manual formatting to ensure local time is preserved and sent correctly
      const toLocalISO = (d: Date) => {
        const offset = d.getTimezoneOffset() * 60000
        const localISOTime = (new Date(d.getTime() - offset)).toISOString().slice(0, 19)
        return localISOTime
      }

      const requestData = {
        leaveTypeId: selectedType.id,
        startDate: toLocalISO(finalStartDate),
        endDate: toLocalISO(finalEndDate),
        reason: reason
      }

      await createLeaveRequestMultipart(requestData, file as File)
      
      navigate('/leave-requests')
    } catch (error) {
      console.error('İzin oluşturulamadı', error)
      alert('İzin talebi oluşturulurken bir hata oluştu.')
    } finally {
      setLoading(false)
    }
  }
  
  // Custom Calendar Render Logic
  const calendarDays = generateCalendarDays(currentMonth)
  
  // Balance Display Logic
  const getBalanceInfo = (typeId: number) => {
    const type = leaveTypes.find(t => t.id === typeId)
    if (!type) return null
    
    // Bakiyesiz (Sınırsız) İzin Türleri için bakiye gösterme
    const name = type.name.toLowerCase()
    if (name.includes('hastalık') || name.includes('ücretsiz') || name.includes('babalık') || name.includes('evlilik') || name.includes('cenaze') || name.includes('doğum')) {
        return null
    }

    const bal = balances.find(b => b.leaveTypeId === typeId)
    if (!bal) return null
    
    // Mazeret/Saatlik kontrolü
    const isHourlyType = name.includes('mazeret')
    
    if (isHourlyType && bal.remainingHours > 0) {
        return { text: `Kalan: ${bal.remainingHours} Saat`, color: 'bg-yellow-100 text-yellow-700' }
    }
    
    if (bal.remainingDays > 10) return { text: `Kalan: ${bal.remainingDays} Gün`, color: 'bg-blue-100 text-blue-700' }
    if (bal.remainingDays > 3) return { text: `Kalan: ${bal.remainingDays} Gün`, color: 'bg-yellow-100 text-yellow-700' }
    return { text: `Kalan: ${bal.remainingDays} Gün`, color: 'bg-red-100 text-red-700' }
  }

  // Calculate Duration Text
  const getDurationText = () => {
    if (!startDate) return ''
    if (isHourly) {
        // Saat farkı
        const startH = parseInt(startTime.split(':')[0])
        const endH = parseInt(endTime.split(':')[0])
        const diff = endH - startH
        return `Toplam: ${diff > 0 ? diff : 0} Saat`
    }
    if (!endDate) return 'Toplam: 1 Gün'
    
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1 
    return `Toplam: ${diffDays} Gün`
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Yeni İzin Talebi</h1>
      </div>

      <div className="space-y-8">
        {/* 1. İzin Türü */}
        <section>
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">İzin Türü</h2>
            {leaveTypes.length === 0 ? (
                <div className="text-gray-500 italic p-4">Tanımlı izin türü bulunamadı. Lütfen İK ile iletişime geçiniz.</div>
            ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {leaveTypes.map(type => {
                    const balanceInfo = getBalanceInfo(type.id)
                    const isSelected = selectedType?.id === type.id
                    return (
                        <div 
                            key={type.id}
                            onClick={() => { setSelectedType(type); setStartDate(null); setEndDate(null); }}
                            className={`
                                cursor-pointer rounded-xl border-2 p-4 transition-all duration-200 relative overflow-hidden group
                                ${isSelected 
                                    ? 'border-blue-500 bg-blue-50/50 shadow-md' 
                                    : 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm'
                                }
                            `}
                        >
                            <div className="flex flex-col items-center text-center p-2">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${isSelected ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500 group-hover:bg-blue-50 group-hover:text-blue-500'}`}>
                                    {type.name.includes('Yıllık') ? <CalendarIcon size={24} /> : 
                                     type.name.includes('Hastalık') ? <span className="text-xl font-bold">+</span> : 
                                     <Clock size={24} />}
                                </div>
                                <h3 className={`font-semibold mb-2 ${isSelected ? 'text-blue-900' : 'text-gray-700'}`}>{type.name}</h3>
                                {balanceInfo && (
                                    <div className={`text-xs px-3 py-1 rounded-full font-medium ${balanceInfo.color}`}>
                                        {balanceInfo.text}
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
            )}
        </section>

        {/* 2. Tarih Aralığı */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
             <div className="flex items-center justify-between mb-6">
                 <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Tarih Aralığı</h2>
                 {startDate && (
                     <div className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-semibold">
                         {getDurationText()}
                     </div>
                 )}
             </div>

             <div className="flex flex-col lg:flex-row gap-8">
                 {/* Takvim */}
                 <div className="flex-1">
                     <div className="flex items-center justify-between mb-4 px-2">
                         <button onClick={() => setCurrentMonth(addMonths(currentMonth, -1))} className="p-1 hover:bg-gray-100 rounded-full"><ChevronLeft className="w-5 h-5" /></button>
                         <span className="font-semibold text-lg">{getMonthName(currentMonth)}</span>
                         <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-gray-100 rounded-full rotate-180"><ChevronLeft className="w-5 h-5" /></button>
                     </div>
                     <div className="grid grid-cols-7 mb-2 text-center text-xs font-semibold text-gray-400">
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
                                         h-10 w-full rounded-md flex items-center justify-center text-sm transition-all
                                         ${disabled ? 'text-gray-300 cursor-not-allowed' : 'hover:bg-blue-50'}
                                         ${isStart ? 'bg-blue-600 text-white hover:bg-blue-700' : ''}
                                         ${isEnd ? 'bg-blue-600 text-white hover:bg-blue-700' : ''}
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

                 {/* Sağ Panel: Tarih Detayı veya Saat Seçimi */}
                 <div className="w-full lg:w-72 bg-gray-50/50 rounded-lg p-4 border border-gray-100 flex flex-col justify-center">
                    {!startDate ? (
                        <div className="text-center text-gray-400 py-8">
                            <CalendarIcon className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <p>Lütfen takvimden bir tarih seçiniz.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div>
                                <label className="text-xs font-semibold text-gray-500 uppercase">Başlangıç</label>
                                <div className="text-lg font-medium text-gray-900 mt-1">
                                    {formatDateTR(startDate)}
                                </div>
                                {isHourly && (
                                    <Input
                                        type="time" 
                                        value={startTime} 
                                        onChange={(e) => handleStartTimeChange(e.target.value)}
                                        className="mt-2 bg-white"
                                    />
                                )}
                            </div>
                            
                            {(endDate || (isHourly && startTime)) && (
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 uppercase">Bitiş</label>
                                    <div className="text-lg font-medium text-gray-900 mt-1">
                                        {formatDateTR(endDate || startDate)}
                                    </div>
                                    {isHourly && startTime && (
                                        <Input 
                                            type="time" 
                                            value={endTime} 
                                            onChange={(e) => setEndTime(e.target.value)}
                                            className="mt-2 bg-white"
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                 </div>
             </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* 3. Açıklama */}
            <section>
                 <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Açıklama</h2>
                 <textarea 
                     placeholder="İzin sebebinizi kısaca belirtiniz (Opsiyonel)..." 
                     className="w-full min-h-[128px] p-3 rounded-md border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none bg-white text-sm"
                     value={reason}
                     onChange={(e) => setReason(e.target.value)}
                 />
            </section>

            {/* 4. Dosya Yükleme */}
            <section>
                 <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center justify-between">
                     <span>Dosya Ekle</span>
                     <span className="text-xs font-normal text-gray-400 lowercase">(Max 5MB)</span>
                 </h2>
                 <div className={`
                    border-2 border-dashed rounded-xl p-6 h-32 flex flex-col items-center justify-center text-center transition-colors
                    ${file ? 'border-blue-500 bg-blue-50/30' : 'border-gray-200 hover:border-blue-400 hover:bg-gray-50'}
                 `}>
                    <input 
                        type="file" 
                        id="file-upload" 
                        className="hidden" 
                        onChange={handleFileChange}
                        accept=".pdf,.jpg,.jpeg,.png"
                    />
                    
                    {file ? (
                        <div className="relative w-full flex items-center gap-3 bg-white p-3 rounded-lg border border-blue-100 shadow-sm">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 shrink-0">
                                <FileText size={20} />
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                                <div className="text-sm font-medium text-gray-900 truncate">{file.name}</div>
                                <div className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                            </div>
                            <button onClick={(e) => { e.preventDefault(); setFile(null); }} className="p-1 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-full transition-colors">
                                <X size={18} />
                            </button>
                        </div>
                    ) : (
                        <label htmlFor="file-upload" className="cursor-pointer w-full h-full flex flex-col items-center justify-center">
                            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center text-gray-500 mb-3 group-hover:scale-110 transition-transform">
                                <Upload size={20} />
                            </div>
                            <div className="text-sm font-medium text-gray-700">Dosya Seçin veya Sürükleyin</div>
                            <div className="text-xs text-gray-400 mt-1">PDF, JPG, PNG</div>
                        </label>
                    )}
                 </div>
                 {fileError && <p className="text-xs text-red-500 mt-2">{fileError}</p>}
            </section>
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-end gap-4 pt-4 border-t border-gray-100">
            <Button variant="outline" size="lg" onClick={() => navigate(-1)} className="min-w-[120px]">
                Vazgeç
            </Button>
            <Button 
                onClick={handleSubmit} 
                disabled={!selectedType || !startDate || loading}
                size="lg" 
                className="min-w-[160px] bg-blue-600 hover:bg-blue-700 text-white gap-2"
            >
                {loading ? 'Gönderiliyor...' : (
                    <>
                        Talebi Gönder
                        <Check size={18} />
                    </>
                )}
            </Button>
        </div>

      </div>
    </div>
  )
}
