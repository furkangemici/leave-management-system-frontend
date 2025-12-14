import { useEffect, useState } from 'react'
import { getAllHolidayTemplates } from '../../services/api/holidayTemplates'
import { getPublicHolidaysByYear, createBulkHolidays, createPublicHoliday, deletePublicHoliday } from '../../services/api/publicHolidays'
import type { HolidayTemplateResponse, PublicHolidayResponse, BulkHolidayCreateRequest, PublicHolidayCreateRequest } from '../../types/leaves'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Calendar, Plus, Trash2, AlertCircle, CalendarDays, ArrowLeft, ArrowRight, Save } from 'lucide-react'

export default function PublicHolidaysPage() {
  const [templates, setTemplates] = useState<HolidayTemplateResponse[]>([])
  const [holidays, setHolidays] = useState<PublicHolidayResponse[]>([])
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Aktif sekme
  const [activeTab, setActiveTab] = useState<'view' | 'bulk' | 'single'>('view')
  
  // Toplu ekleme için tarih mapping
  const [holidayDates, setHolidayDates] = useState<Record<number, { startDate: string; endDate?: string }>>({})
  
  // Tekil ekleme formu
  const [singleHoliday, setSingleHoliday] = useState<PublicHolidayCreateRequest>({
    name: '',
    startDate: '',
    endDate: null,
    isHalfDay: false
  })

  useEffect(() => {
    loadTemplates()
  }, [])

  useEffect(() => {
    if (selectedYear) {
      loadHolidaysByYear(selectedYear)
    }
  }, [selectedYear])

  const loadTemplates = async () => {
    try {
      const data = await getAllHolidayTemplates()
      setTemplates(data)
    } catch (e: any) {
      setError(e.message)
    }
  }

  const loadHolidaysByYear = async (year: number) => {
    try {
      setLoading(true)
      const data = await getPublicHolidaysByYear(year)
      setHolidays(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDateChange = (templateId: number, field: 'startDate' | 'endDate', value: string) => {
    setHolidayDates(prev => ({
      ...prev,
      [templateId]: {
        ...prev[templateId],
        [field]: value
      }
    }))
  }

  const handleBulkCreate = async () => {
    try {
      const filledHolidays = Object.entries(holidayDates)
        .filter(([_, dates]) => dates.startDate)
        .map(([templateId, dates]) => ({
          templateId: Number(templateId),
          startDate: dates.startDate,
          endDate: dates.endDate || null
        }))

      if (filledHolidays.length === 0) {
        alert('Lütfen en az bir tatil tarihi girin')
        return
      }

      const request: BulkHolidayCreateRequest = {
        year: selectedYear,
        holidays: filledHolidays
      }

      await createBulkHolidays(request)
      setHolidayDates({})
      setActiveTab('view')
      await loadHolidaysByYear(selectedYear)
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  const handleSingleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Tarih validasyonu - seçili yıl dışında tarih seçilemesin
    const selectedDate = new Date(singleHoliday.startDate)
    if (selectedDate.getFullYear() !== selectedYear) {
      alert(`Lütfen ${selectedYear} yılına ait bir tarih seçin`)
      return
    }
    
    try {
      await createPublicHoliday(singleHoliday)
      setSingleHoliday({ name: '', startDate: '', endDate: null, isHalfDay: false })
      setActiveTab('view')
      await loadHolidaysByYear(selectedYear)
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Bu resmi tatili silmek istediğinize emin misiniz?')) return
    try {
      await deletePublicHoliday(id)
      await loadHolidaysByYear(selectedYear)
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' })
  }

  const formatDuration = (days: number, isHalfDay: boolean) => {
    if (isHalfDay) return '0.5 Gün'
    return `${days} Gün`
  }

  const fixedTemplates = templates.filter(t => !t.isMovable)
  const movableTemplates = templates.filter(t => t.isMovable)

  if (error) return (
    <div className="p-4 bg-red-50 text-red-700 rounded-lg flex items-center gap-2">
        <AlertCircle size={20} />
        <p>Hata: {error}</p>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Resmi Tatil Yönetimi</h1>
          <p className="text-gray-500 mt-1">Yıllık resmi tatil takvimini buradan oluşturun ve yönetin.</p>
        </div>
        
        <div className="flex items-center bg-white border rounded-lg shadow-sm p-1">
            <button 
                onClick={() => setSelectedYear(selectedYear - 1)}
                className="p-2 hover:bg-gray-50 rounded-md text-gray-500 transition-colors"
            >
                <ArrowLeft size={16} />
            </button>
            <div className="px-4 font-bold text-lg min-w-[80px] text-center">{selectedYear}</div>
            <button 
                onClick={() => setSelectedYear(selectedYear + 1)}
                className="p-2 hover:bg-gray-50 rounded-md text-gray-500 transition-colors"
            >
                <ArrowRight size={16} />
            </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b">
        <div className="flex space-x-8">
            <button
                onClick={() => setActiveTab('view')}
                className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                    activeTab === 'view' 
                    ? 'border-blue-600 text-blue-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
                <CalendarDays size={18} />
                Mevcut Tatiller
            </button>
            <button
                onClick={() => setActiveTab('bulk')}
                className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                    activeTab === 'bulk' 
                    ? 'border-blue-600 text-blue-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
                <Save size={18} />
                Yıllık Planlama
            </button>
            <button
                onClick={() => setActiveTab('single')}
                className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
                    activeTab === 'single' 
                    ? 'border-blue-600 text-blue-600' 
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
                <Plus size={18} />
                Tekil Ekle
            </button>
        </div>
      </div>

      {/* Mevcut Tatiller */}
      {activeTab === 'view' && (
        <Card className="border-none shadow-sm">
          <CardContent className="p-0">
            {loading ? (
               <div className="flex items-center justify-center min-h-[300px]">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
               </div>
            ) : holidays.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center text-gray-500 bg-gray-50/50 rounded-lg m-4 border-2 border-dashed border-gray-200">
                    <Calendar className="w-12 h-12 text-gray-300 mb-3" />
                    <p className="text-lg font-medium text-gray-900">Bu yıl tatil bulunmuyor</p>
                    <p className="text-sm">"Yıllık Planlama" sekmesinden tatilleri otomatik oluşturabilirsiniz.</p>
                </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                    <tr>
                      <th className="px-6 py-4 font-medium">Tatil Adı</th>
                      <th className="px-6 py-4 font-medium">Başlangıç</th>
                      <th className="px-6 py-4 font-medium">Bitiş</th>
                      <th className="px-6 py-4 font-medium">Süre</th>
                      <th className="px-6 py-4 font-medium">Yarım Gün</th>
                      <th className="px-6 py-4 font-medium text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {holidays.map((holiday) => (
                      <tr key={holiday.id} className="bg-white hover:bg-gray-50/50 transition-colors group">
                        <td className="px-6 py-4 font-medium text-gray-900">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
                                    <Calendar size={18} />
                                </div>
                                {holiday.name}
                            </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{formatDate(holiday.startDate)}</td>
                        <td className="px-6 py-4 text-gray-600">{formatDate(holiday.endDate)}</td>
                        <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                                {formatDuration(holiday.durationDays, holiday.isHalfDay)}
                            </span>
                        </td>
                        <td className="px-6 py-4">
                            {holiday.isHalfDay ? 
                                <span className="text-orange-600 font-medium text-xs">Evet</span> : 
                                <span className="text-gray-400 text-xs">-</span>
                            }
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button 
                                size="sm" 
                                variant="ghost" 
                                className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full"
                                onClick={() => handleDelete(holiday.id)}
                                title="Sil"
                            >
                                <Trash2 size={16} />
                            </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Yıllık Tatilleri Belirle (Toplu Ekleme) */}
      {activeTab === 'bulk' && (
        <Card className="border-none shadow-sm">
          <CardHeader className="bg-gray-50/50 border-b">
            <CardTitle>{selectedYear} Yılı İçin Tatil Tarihleri Belirle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-8 p-6">
            {/* Sabit Tatiller */}
            <div>
              <h3 className="font-semibold mb-4 text-lg flex items-center gap-2">
                 <div className="w-1 h-6 bg-blue-500 rounded-full"></div>
                 Sabit Tatiller
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {fixedTemplates.map((template) => (
                  <div key={template.id} className="group p-4 border rounded-xl hover:border-blue-200 hover:bg-blue-50/30 transition-all bg-white shadow-sm hover:shadow-md">
                    <div className="mb-3">
                      <div className="font-semibold text-gray-900">{template.name}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {template.durationDays} gün süreli
                        {template.isHalfDayBefore && ' (arife yarım gün)'}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-500 mb-1 block">Tarih</label>
                      <Input
                        type="date"
                        value={holidayDates[template.id]?.startDate || ''}
                        onChange={(e) => handleDateChange(template.id, 'startDate', e.target.value)}
                        min={`${selectedYear}-01-01`}
                        max={`${selectedYear}-12-31`}
                        className="bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hareketli Tatiller (Dini Bayramlar) */}
            <div>
              <h3 className="font-semibold mb-4 text-lg flex items-center gap-2">
                 <div className="w-1 h-6 bg-purple-500 rounded-full"></div>
                 Dini Bayramlar & Hareketli Günler
              </h3>
              <div className="space-y-4">
                {movableTemplates.map((template) => (
                  <div key={template.id} className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 border rounded-xl hover:border-purple-200 hover:bg-purple-50/30 transition-all bg-white shadow-sm hover:shadow-md">
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{template.name}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {template.durationDays} gün süreli
                        {template.isHalfDayBefore && ' (arife yarım gün)'}
                      </div>
                    </div>
                    <div className="flex gap-4 w-full sm:w-auto">
                      <div className="flex-1 sm:w-48">
                        <label className="text-xs font-medium text-gray-500 mb-1 block">Başlangıç</label>
                        <Input
                          type="date"
                          value={holidayDates[template.id]?.startDate || ''}
                          onChange={(e) => handleDateChange(template.id, 'startDate', e.target.value)}
                          min={`${selectedYear}-01-01`}
                          max={`${selectedYear}-12-31`}
                          className="bg-white"
                        />
                      </div>
                      <div className="flex-1 sm:w-48">
                        <label className="text-xs font-medium text-gray-500 mb-1 block">Bitiş</label>
                        <Input
                          type="date"
                          value={holidayDates[template.id]?.endDate || ''}
                          onChange={(e) => handleDateChange(template.id, 'endDate', e.target.value)}
                          min={`${selectedYear}-01-01`}
                          max={`${selectedYear}-12-31`}
                          className="bg-white"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => setActiveTab('view')} className="bg-white">
                İptal
              </Button>
              <Button onClick={handleBulkCreate} size="lg" className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20">
                <Save size={18} className="mr-2" /> Tatilleri Kaydet
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Yeni Tatil Ekle (Tekil) */}
      {activeTab === 'single' && (
        <div className="max-w-xl mx-auto">
            <Card className="border-none shadow-lg">
            <CardHeader className="bg-gray-50/50 border-b">
                <CardTitle>Yeni Resmi Tatil Ekle</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
                <form onSubmit={handleSingleCreate} className="space-y-6">
                <div>
                    <label className="block text-sm font-medium mb-1.5 text-gray-700">Tatil Adı</label>
                    <Input
                    value={singleHoliday.name}
                    onChange={(e) => setSingleHoliday({ ...singleHoliday, name: e.target.value })}
                    placeholder="Örn: Şirket Piknik Günü"
                    className="bg-white"
                    required
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1.5 text-gray-700">Başlangıç Tarihi</label>
                        <Input
                        type="date"
                        value={singleHoliday.startDate}
                        onChange={(e) => setSingleHoliday({ ...singleHoliday, startDate: e.target.value })}
                        min={`${selectedYear}-01-01`}
                        max={`${selectedYear}-12-31`}
                        className="bg-white"
                        required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1.5 text-gray-700">Bitiş Tarihi (Opsiyonel)</label>
                        <Input
                        type="date"
                        value={singleHoliday.endDate || ''}
                        onChange={(e) => setSingleHoliday({ ...singleHoliday, endDate: e.target.value || null })}
                        min={`${selectedYear}-01-01`}
                        max={`${selectedYear}-12-31`}
                        className="bg-white"
                        />
                        <p className="text-[10px] text-gray-400 mt-1">Boş bırakılırsa 1 gün sayılır</p>
                    </div>
                </div>

                <div className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setSingleHoliday({ ...singleHoliday, isHalfDay: !singleHoliday.isHalfDay })}>
                    <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    checked={singleHoliday.isHalfDay}
                    onChange={(e) => setSingleHoliday({ ...singleHoliday, isHalfDay: e.target.checked })}
                    />
                    <label className="text-sm font-medium text-gray-700">
                    Yarım gün tatil
                    </label>
                </div>

                <div className="flex gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={() => setActiveTab('view')} className="flex-1 bg-white">
                       İptal
                    </Button>
                    <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20">
                       Tatil Ekle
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
