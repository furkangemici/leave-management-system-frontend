import { useEffect, useState } from 'react'
import { getAllDepartments, createDepartment, updateDepartment, deleteDepartment } from '../../services/api/departments'
import { getAllUsers } from '../../services/api/auth'
import type { DepartmentResponse, DepartmentCreateRequest } from '../../types/metadata'
import type { UserResponse } from '../../services/api/auth'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Building2, Plus, Search, Pencil, Trash2, Users, AlertCircle } from 'lucide-react'

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  
  // Form state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState<DepartmentCreateRequest>({
    name: '',
    managerId: null
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [depts, usersData] = await Promise.all([
        getAllDepartments(),
        getAllUsers().catch(() => [])
      ])
      setDepartments(depts)
      setUsers(usersData)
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
        await updateDepartment(editingId, formData)
      } else {
        await createDepartment(formData)
      }
      setIsModalOpen(false)
      setEditingId(null)
      setFormData({ name: '', managerId: null })
      await loadData()
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  const handleEdit = (dept: DepartmentResponse) => {
    setEditingId(dept.id)
    setFormData({
      name: dept.name,
      managerId: dept.managerId || null
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Bu departmanı silmek istediğinize emin misiniz?')) return
    try {
      await deleteDepartment(id)
      setDepartments(prevDepts => prevDepts.filter(dept => dept.id !== id))
      await loadData()
    } catch (e: any) {
      alert('Hata: ' + e.message)
    }
  }

  const filteredDepartments = departments.filter(dept => 
    dept.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (dept.managerName && dept.managerName.toLowerCase().includes(searchQuery.toLowerCase()))
  )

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
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Departman Yönetimi</h1>
          <p className="text-gray-500 mt-1">Şirket organizasyon yapısını ve departmanları buradan yönetin.</p>
        </div>
        <Button onClick={() => {
          setEditingId(null)
          setFormData({ name: '', managerId: null })
          setIsModalOpen(true)
        }} className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
          <Plus size={18} /> Yeni Departman
        </Button>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-0">
          {/* Toolbar */}
          <div className="p-4 border-b bg-gray-50/50 flex justify-between items-center">
             <div className="relative max-w-sm w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input 
                   placeholder="Departman ara..." 
                   value={searchQuery}
                   onChange={(e) => setSearchQuery(e.target.value)}
                   className="pl-9 bg-white"
                />
             </div>
             <div className="text-sm text-gray-500">
                Toplam <strong>{filteredDepartments.length}</strong> departman
             </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                <tr>
                  <th className="px-6 py-4 font-medium">Departman Adı</th>
                  <th className="px-6 py-4 font-medium">Yönetici</th>
                  <th className="px-6 py-4 font-medium text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredDepartments.length === 0 ? (
                    <tr>
                        <td colSpan={3} className="px-6 py-12 text-center text-gray-500">
                            <Building2 className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                            <p className="text-lg font-medium text-gray-900">Departman Bulunamadı</p>
                            <p className="text-sm">Arama kriterlerine uygun sonuç yok.</p>
                        </td>
                    </tr>
                ) : (
                    filteredDepartments.map((dept) => (
                    <tr key={dept.id} className="bg-white hover:bg-gray-50/50 transition-colors group">
                        <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-100 transition-colors">
                                    <Building2 size={18} />
                                </div>
                                <span className="font-medium text-gray-900">{dept.name}</span>
                            </div>
                        </td>
                        <td className="px-6 py-4">
                            {dept.managerName ? (
                                <div className="flex items-center gap-2 text-gray-700">
                                    <Users size={16} className="text-gray-400" />
                                    {dept.managerName}
                                </div>
                            ) : (
                                <span className="text-gray-400 italic">Atanmamış</span>
                            )}
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                                <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-full"
                                    onClick={() => handleEdit(dept)}
                                    title="Düzenle"
                                >
                                    <Pencil size={16} />
                                </Button>
                                <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-full"
                                    onClick={() => handleDelete(dept.id)}
                                    title="Sil"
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
          <Card className="w-full max-w-md shadow-xl border-0 overflow-hidden">
            <CardHeader className="bg-gray-50/50 border-b pb-4">
              <CardTitle className="text-xl">{editingId ? 'Departmanı Düzenle' : 'Yeni Departman Ekle'}</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Departman Adı</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="Örn: İnsan Kaynakları"
                    className="bg-white border-gray-200 focus:border-blue-500 transition-colors"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Yönetici (Opsiyonel)</label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <select
                        value={formData.managerId || ''}
                        onChange={(e) => setFormData({ ...formData, managerId: e.target.value ? Number(e.target.value) : null })}
                        className="flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 pl-9 text-sm focus-visible:outline-none focus:border-blue-500 transition-colors"
                    >
                        <option value="">Yönetici Seçiniz</option>
                        {users.map((user) => (
                        <option key={user.id} value={user.id}>
                            {user.firstName} {user.lastName}
                        </option>
                        ))}
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 justify-end pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="bg-white">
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
