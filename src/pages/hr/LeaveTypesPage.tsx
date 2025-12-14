import { useEffect, useState } from 'react'
import { getAllLeaveTypesForHR, createLeaveType, updateLeaveType, deleteLeaveType } from '../../services/api/leaveTypes'
import type { LeaveTypeResponse, LeaveTypeCreateRequest } from '../../types/metadata'
import { RequestUnit } from '../../types/enums'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { FileText, Plus, Trash2, Check, X, Clock, Settings, AlertCircle } from 'lucide-react'

export default function LeaveTypesPage() {
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Form state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState<LeaveTypeCreateRequest>({
    name: '',
    isPaid: true,
    deductsFromAnnual: false,
    documentRequired: false,
    workflowDefinition: null,
    requestUnit: RequestUnit.DAY
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await getAllLeaveTypesForHR()
      setLeaveTypes(data)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingId) {
        await updateLeaveType(editingId, formData)
      } else {
        await createLeaveType(formData)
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
      isPaid: true,
      deductsFromAnnual: false,
      documentRequired: false,
      workflowDefinition: null,
      requestUnit: RequestUnit.DAY
    })
  }

  const handleEdit = (type: LeaveTypeResponse) => {
    setEditingId(type.id)
    setFormData({
      name: type.name,
      isPaid: type.isPaid,
      deductsFromAnnual: type.deductsFromAnnual,
      documentRequired: type.documentRequired || false,
      workflowDefinition: type.workflowDefinition || null,
      requestUnit: type.requestUnit
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Bu izin türünü silmek istediğinize emin misiniz?')) return
    try {
      await deleteLeaveType(id)
      setLeaveTypes(prevTypes => prevTypes.filter(type => type.id !== id))
      await loadData()
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  )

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
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">İzin Türü Yönetimi</h1>
          <p className="text-gray-500 mt-1">Sistemdeki izin türlerini ve kurallarını buradan yapılandırın.</p>
        </div>
        <Button onClick={() => {
          setEditingId(null)
          resetForm()
          setIsModalOpen(true)
        }} className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
          <Plus size={18} /> Yeni İzin Türü
        </Button>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                <tr>
                  <th className="px-6 py-4 font-medium">İzin Türü</th>
                  <th className="px-6 py-4 font-medium text-center">Ücretli</th>
                  <th className="px-6 py-4 font-medium text-center">Yıllık İzinden Düşer</th>
                  <th className="px-6 py-4 font-medium text-center">Belge Gerekli</th>
                  <th className="px-6 py-4 font-medium text-center">Birim</th>
                  <th className="px-6 py-4 font-medium text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {leaveTypes.map((type) => (
                  <tr key={type.id} className="bg-white hover:bg-gray-50/50 transition-colors group">
                    <td className="px-6 py-4 font-medium text-gray-900">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                                <FileText size={18} />
                            </div>
                            {type.name}
                        </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                        {type.isPaid ? 
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-100">
                                <Check size={12} strokeWidth={3} /> Evet
                            </span> : 
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                                <X size={12} strokeWidth={3} /> Hayır
                            </span>
                        }
                    </td>
                    <td className="px-6 py-4 text-center">
                        {type.deductsFromAnnual ? 
                             <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                                <Check size={12} strokeWidth={3} /> Evet
                            </span> : 
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                                <X size={12} strokeWidth={3} /> Hayır
                            </span>
                        }
                    </td>
                    <td className="px-6 py-4 text-center">
                        {type.documentRequired ? 
                             <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">
                                <Check size={12} strokeWidth={3} /> Evet
                            </span> : 
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                                <X size={12} strokeWidth={3} /> Hayır
                            </span>
                        }
                    </td>
                    <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-50 border rounded-md text-xs font-medium text-gray-700">
                             <Clock size={14} className="text-gray-400" />
                             {type.requestUnit === RequestUnit.DAY ? 'Gün Bazlı' : 'Saat Bazlı'}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                            <Button 
                                size="sm" 
                                variant="ghost" 
                                className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-full"
                                onClick={() => handleEdit(type)}
                                title="Düzenle"
                            >
                                <Settings size={16} />
                            </Button>
                            <Button 
                                size="sm" 
                                variant="ghost" 
                                className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full"
                                onClick={() => handleDelete(type.id)}
                                title="Sil"
                            >
                                <Trash2 size={16} />
                            </Button>
                        </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <Card className="w-full max-w-lg shadow-xl border-0 overflow-hidden max-h-[90vh] flex flex-col">
            <CardHeader className="bg-gray-50/50 border-b pb-4 shrink-0">
              <CardTitle className="text-xl">{editingId ? 'İzin Türünü Düzenle' : 'Yeni İzin Türü Oluştur'}</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 overflow-y-auto">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-gray-700">İzin Türü Adı</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Örn: Yıllık İzin"
                    className="bg-white border-gray-200 focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setFormData({ ...formData, isPaid: !formData.isPaid })}>
                        <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            checked={formData.isPaid}
                            onChange={(e) => setFormData({ ...formData, isPaid: e.target.checked })}
                        />
                        <span className="text-sm font-medium text-gray-700">Ücretli İzin</span>
                    </div>

                    <div className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setFormData({ ...formData, deductsFromAnnual: !formData.deductsFromAnnual })}>
                        <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            checked={formData.deductsFromAnnual}
                            onChange={(e) => setFormData({ ...formData, deductsFromAnnual: e.target.checked })}
                        />
                        <span className="text-sm font-medium text-gray-700">Yıllık İzinden Düşer</span>
                    </div>

                    <div className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setFormData({ ...formData, documentRequired: !formData.documentRequired })}>
                        <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            checked={formData.documentRequired}
                            onChange={(e) => setFormData({ ...formData, documentRequired: e.target.checked })}
                        />
                        <span className="text-sm font-medium text-gray-700">Belge Gerekli</span>
                    </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5 text-gray-700">İstek Birimi</label>
                  <select
                    value={formData.requestUnit}
                    onChange={(e) => setFormData({ ...formData, requestUnit: e.target.value as RequestUnit })}
                    className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus-visible:outline-none"
                    required
                  >
                    <option value={RequestUnit.DAY}>Gün (Tam Gün)</option>
                    <option value={RequestUnit.HOUR}>Saat (Saatlik İzin)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5 text-gray-700">Workflow Tanımı (Opsiyonel)</label>
                  <Input
                    value={formData.workflowDefinition || ''}
                    onChange={(e) => setFormData({ ...formData, workflowDefinition: e.target.value || null })}
                    placeholder="Örn: MANAGER->HR->CEO"
                    className="bg-white border-gray-200 focus:border-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Onay sürecini özelleştirmek için kullanılır.</p>
                </div>

                <div className="flex gap-3 justify-end pt-4 border-t">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="bg-white text-gray-700">
                    İptal
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white min-w-[100px]">
                    {editingId ? 'Güncelle' : 'Oluştur'}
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
