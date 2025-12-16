
import { useEffect, useState, useMemo } from 'react'
import { Card, CardContent } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { getDepartments, getRoles, invite, getAllUsers, deactivateUser, reactivateUser, type DepartmentResponse, type RoleResponse, type InviteRequest, type UserResponse } from '../services/api/auth'
import { Search, UserPlus, X, Mail, Building2, UserCircle, Briefcase, Clock, Shield, Trash2, AlertTriangle, RefreshCw } from 'lucide-react'
import { useAuthStore } from '../store/auth'

export type AdminUser = {
  id: number
  email: string
  firstName?: string | null
  lastName?: string | null
  departmentName?: string | null
  role?: string | null
  isActive?: boolean
}

const roleMap: Record<string, { label: string, color: string }> = {
  'Sistem Yöneticisi': { label: 'Sistem Yöneticisi', color: 'bg-red-100 text-red-700' },
  'Birim Yöneticisi': { label: 'Birim Yöneticisi', color: 'bg-indigo-100 text-indigo-700' },
  'İK Yöneticisi': { label: 'İK Yöneticisi', color: 'bg-purple-100 text-purple-700 font-semibold' },
  'İnsan Kaynakları': { label: 'İnsan Kaynakları', color: 'bg-pink-100 text-pink-700' },
  'Muhasebe': { label: 'Muhasebe', color: 'bg-yellow-100 text-yellow-700' },
  'CEO': { label: 'CEO', color: 'bg-gray-800 text-white' },
  'Çalışan': { label: 'Çalışan', color: 'bg-blue-50 text-blue-700' },
}

// Helper to determine display role
const getDisplayRole = (roles: string[]): string => {
    if (roles.includes('CEO')) return 'CEO'
    if (roles.includes('HR') && roles.includes('MANAGER')) return 'İK Yöneticisi'
    if (roles.includes('MANAGER')) return 'Birim Yöneticisi'
    if (roles.includes('HR')) return 'İnsan Kaynakları'
    if (roles.includes('ACCOUNTING')) return 'Muhasebe'
    if (roles.includes('ADMIN')) return 'Sistem Yöneticisi'
    return 'Çalışan'
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const { userId: currentUserId, userEmail: currentUserEmail } = useAuthStore()
  console.log('Current User:', { id: currentUserId, email: currentUserEmail })
  
  // Filters
  const [query, setQuery] = useState('')
  const [selectedDept, setSelectedDept] = useState<string>('ALL')
  const [selectedRoleStatus, setSelectedRoleStatus] = useState<string>('ALL')
  const [selectedActiveStatus, setSelectedActiveStatus] = useState<string>('ALL')

  const [roles, setRoles] = useState<RoleResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  
  // Invite Form State
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviteMessage, setInviteMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Delete State
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [dailyWorkHours, setDailyWorkHours] = useState('8')
  const [departmentId, setDepartmentId] = useState<number | ''>('')
  const [roleId, setRoleId] = useState<number | ''>('')

  useEffect(() => {
    let mounted = true
    async function loadData() {
      try {
        const [usersData, rolesData, departmentsData] = await Promise.allSettled([
          getAllUsers().catch(() => []),
          getRoles().catch(() => []),
          getDepartments().catch(() => [])
        ])
        
        if (!mounted) return
        
        if (usersData.status === 'fulfilled' && Array.isArray(usersData.value)) {
          console.log('Sample user:', usersData.value[0])
          const formattedUsers = usersData.value.map((user: UserResponse) => {
            const roles = user.roles || []
            const displayRole = getDisplayRole(roles)
            
            // Check for common active flags
            const activeStatus = user.isActive ?? (user as any).enabled ?? true

            return {
              id: user.id,
              email: user.email,
              firstName: user.firstName || null,
              lastName: user.lastName || null,
              departmentName: user.departmentName || '-',
              role: displayRole,
              isActive: activeStatus
            }
          })
          // Sort users: current user first, then by ID
          const sortedUsers = formattedUsers.sort((a, b) => {
            // Current user always first
            if (a.id === currentUserId || a.email === currentUserEmail) return -1
            if (b.id === currentUserId || b.email === currentUserEmail) return 1
            // Then sort by ID
            return a.id - b.id
          })
          setUsers(sortedUsers)
        }
        
        if (rolesData.status === 'fulfilled') setRoles(rolesData.value)
        if (departmentsData.status === 'fulfilled') setDepartments(departmentsData.value)
        
      } catch (error: any) {
        console.error(error)
        setError(error.message || 'Veriler yüklenirken bir hata oluştu')
      }
    }
    loadData()
    return () => { mounted = false }
  }, [])

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setInviteError(null)
    setInviteMessage(null)

    if (!departmentId) {
      setInviteError('Lütfen bir departman seçin')
      return
    }

    const hours = Number(dailyWorkHours)
    if (!Number.isFinite(hours) || hours <= 0 || hours > 8) {
      setInviteError('Günlük çalışma saati 0-8 arasında olmalı')
      return
    }

    setInviteLoading(true)
    try {
      const inviteData: InviteRequest = {
        firstName, lastName, email, jobTitle,
        departmentId: Number(departmentId),
        dailyWorkHours: hours,
        roleId: roleId ? Number(roleId) : null
      }

      const res = await invite(inviteData)
      setInviteMessage('Davet başarıyla gönderildi.')
      
      // Update local list
      const dept = departments.find(d => d.id === Number(departmentId))
      
      setUsers(prev => {
        const roles = (res.roles && res.roles.length > 0) ? res.roles : ['EMPLOYEE']
        // Backend rolleri hemen dönmeyebilir invite'da, roleId kullanıp tahmin edebiliriz
        // Ama şimdilik API'den geleni kullanmaya çalışalım.
        // Eğer roleId seçildiyse ve API employee dönüyorsa manual inject etmek gerekebilir ama API invite response'u UserResponse.
        
        // Invite response roles içermeyebilir (eski backend)
        // Eğer invitation'da role seçildiyse onu da dikkate alalım
        let userRoles = [...roles]
        if (roleId) {

        }
        
        const displayRole = getDisplayRole(userRoles)

        return [{
          id: res.id,
          email: res.email,
          firstName: res.firstName,
          lastName: res.lastName,
          departmentName: res.departmentName || dept?.name || '-',
          role: displayRole,
          isActive: true 
        }, ...prev]
      })

      setTimeout(() => {
        setIsInviteModalOpen(false)
        resetForm()
      }, 1500)

    } catch (error: any) {
      setInviteError(error.message || 'Hata oluştu')
    } finally {
      setInviteLoading(false)
    }
  }

  const handleDeleteClick = (user: AdminUser) => {
    if (user.id === currentUserId || user.email === currentUserEmail) return
    setDeleteError(null)
    setUserToDelete(user)
  }

  const handleReactivateClick = async (user: AdminUser) => {
    try {
        await reactivateUser(user.id)
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: true } : u))
    } catch (error: any) {
        setError(error.message || 'Aktifleştirme başarısız')
    }
  }

  const confirmDelete = async () => {
    if (!userToDelete) return
    
    setDeleteLoading(true)
    try {
      // Use deactivate instead of hard delete to properly handle users with existing data (prevents 500 error)
      await deactivateUser(userToDelete.id)
      // Check if it was full delete or soft delete. As per user req, it is soft.
      // We update local state to inactive instead of removing
      setUsers(prev => prev.map(u => u.id === userToDelete.id ? { ...u, isActive: false } : u))
      setUserToDelete(null)
      setUserToDelete(null)
    } catch (error: any) {
      console.error('Delete error:', error)
      setDeleteError(error.message || 'Silme işlemi başarısız oldu')
      // Don't close modal on error so user can see it
    } finally {
      setDeleteLoading(false)
    }
  }

  const resetForm = () => {
    setFirstName(''); setLastName(''); setEmail(''); setJobTitle('')
    setDailyWorkHours('8'); setDepartmentId(''); setRoleId('')
    setInviteError(null); setInviteMessage(null)
  }

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      // Search Filter
      const searchMatch = [u.email, u.firstName, u.lastName, u.departmentName, u.role]
        .join(' ').toLowerCase().includes(query.toLowerCase())
      
      // Department Filter
      const deptMatch = selectedDept === 'ALL' || u.departmentName === selectedDept
      
      // Active Status Filter
      let activeMatch = true
      if (selectedActiveStatus === 'ACTIVE') activeMatch = u.isActive === true
      else if (selectedActiveStatus === 'INACTIVE') activeMatch = u.isActive === false
      
      // Role Filter
      // u.role artık Türkçe (örn: "İK Yöneticisi"). selectedRoleStatus İngilizce (örn: "MANAGER")
      // Map'lememiz lazım.
      if (selectedRoleStatus === 'ALL') return searchMatch && deptMatch && activeMatch
      
      // Rol Mapping
      let roleTextMatch = false
      if (selectedRoleStatus === 'ADMIN') roleTextMatch = u.role === 'Sistem Yöneticisi'
      else if (selectedRoleStatus === 'MANAGER') roleTextMatch = !!u.role?.includes('Yöneticisi') // İK Yöneticisi veya Birim Yöneticisi
      else if (selectedRoleStatus === 'HR') roleTextMatch = !!u.role?.includes('İnsan Kaynakları') || u.role === 'İK Yöneticisi'
      else if (selectedRoleStatus === 'ACCOUNTING') roleTextMatch = u.role === 'Muhasebe'
      // Çalışan seçildiğinde hepsi listelensin (kullanıcı isteği)
      else if (selectedRoleStatus === 'EMPLOYEE') roleTextMatch = true 
      else roleTextMatch = true

      return searchMatch && deptMatch && activeMatch && roleTextMatch
    })
  }, [users, query, selectedDept, selectedRoleStatus, selectedActiveStatus])

  const getInitials = (fname?: string | null, lname?: string | null) => {
    return `${fname?.charAt(0) || ''}${lname?.charAt(0) || ''}`.toUpperCase() || 'U'
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-4">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Kullanıcı Yönetimi</h1>
          <p className="text-sm text-gray-500 mt-1">Sistemdeki kullanıcıları yönetin, filtreleyin ve yeni kişiler davet edin.</p>
        </div>
        <Button onClick={() => setIsInviteModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 shadow-sm flex items-center gap-2">
            <UserPlus size={18} /> Yeni Kullanıcı
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-md border border-red-200 flex items-center gap-2">
            <X size={18} />
            <p>{error}</p>
        </div>
      )}

      {/* Filters & Actions */}
      <Card className="border-none shadow-sm bg-white">
        <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <Input 
                        placeholder="İsim, e-posta veya ünvan ara..." 
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="pl-9 bg-gray-50/50"
                    />
                </div>
                <div className="w-full md:w-64">
                    <div className="relative">
                        <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-gray-50/50 px-3 py-2 pl-9 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={selectedDept}
                            onChange={(e) => setSelectedDept(e.target.value)}
                        >
                            <option value="ALL">Tüm Departmanlar</option>
                            {departments.map(d => (
                                <option key={d.id} value={d.name}>{d.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
                <div className="w-full md:w-48">
                    <div className="relative">
                        <Shield className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-gray-50/50 px-3 py-2 pl-9 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={selectedRoleStatus}
                            onChange={(e) => setSelectedRoleStatus(e.target.value)}
                        >
                            <option value="ALL">Tüm Roller</option>
                            {/* <option value="ADMIN">Yönetici (Admin)</option> */}
                            <option value="MANAGER">Yönetici</option>
                            <option value="HR">İnsan Kaynakları</option>
                            <option value="ACCOUNTING">Muhasebe</option>
                            <option value="EMPLOYEE">Çalışan</option>
                        </select>
                    </div>
                </div>
                <div className="w-full md:w-40">
                    <select
                        className="flex h-10 w-full rounded-md border border-input bg-gray-50/50 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        value={selectedActiveStatus}
                        onChange={(e) => setSelectedActiveStatus(e.target.value)}
                    >
                        <option value="ALL">Tüm Durumlar</option>
                        <option value="ACTIVE">Aktif</option>
                        <option value="INACTIVE">Pasif</option>
                    </select>
                </div>
            </div>
        </CardContent>
      </Card>

      {/* Users List */}
      <Card className="border-none shadow-sm bg-white overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-500 uppercase bg-gray-50/50 border-b">
                    <tr>
                        <th className="px-6 py-4 font-medium">Kullanıcı</th>
                        <th className="px-6 py-4 font-medium">E-posta</th>
                        <th className="px-6 py-4 font-medium">Departman</th>
                        <th className="px-6 py-4 font-medium">Rol</th>
                        <th className="px-6 py-4 font-medium text-right">Durum</th>
                        <th className="px-6 py-4 font-medium text-right">İşlemler</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {filteredUsers.length === 0 ? (
                        <tr>
                            <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                <UserCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                                <p className="text-lg font-medium text-gray-900">Kullanıcı Bulunamadı</p>
                                <p className="text-sm">Arama kriterlerinize uygun kullanıcı yok.</p>
                            </td>
                        </tr>
                    ) : (
                        filteredUsers.map((user) => (
                            <tr key={user.id} className="bg-white hover:bg-gray-50/50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="h-9 w-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs ring-2 ring-white shadow-sm">
                                            {getInitials(user.firstName, user.lastName)}
                                        </div>
                                        <div>
                                            <div className="font-medium text-gray-900">{user.firstName} {user.lastName}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-gray-600">
                                    <div className="flex items-center gap-1.5">
                                        <Mail size={14} className="text-gray-400" />
                                        {user.email}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-1.5 text-gray-700">
                                        <Building2 size={14} className="text-gray-400" />
                                        {user.departmentName}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    {(() => {
                                        const r = user.role || 'Çalışan'
                                        const config = roleMap[r] || { label: r, color: 'bg-gray-100 text-gray-700' }
                                        return (
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
                                                {config.label}
                                            </span>
                                        )
                                    })()}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    {user.isActive ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-50 text-green-700 text-xs font-medium">
                                            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                                            Aktif
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-50 text-red-700 text-xs font-medium">
                                            <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                                            Pasif
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        {user.isActive ? (
                                            (user.id !== currentUserId && user.email !== currentUserEmail) ? (
                                              <button 
                                                  onClick={() => handleDeleteClick(user)}
                                                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                                  title="Kullanıcıyı Pasife Al"
                                              >
                                                  <Trash2 size={18} />
                                              </button>
                                            ) : (
                                              <span className="text-xs text-gray-400 italic px-2">Siz</span>
                                            )
                                        ) : (
                                            <button 
                                                onClick={() => handleReactivateClick(user)}
                                                className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-full transition-colors"
                                                title="Kullanıcıyı Aktifleştir"
                                            >
                                                <RefreshCw size={18} />
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
      </Card>

      {/* Invite Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b flex justify-between items-center bg-gray-50/50">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Yeni Kullanıcı Davet Et</h2>
                <p className="text-sm text-gray-500">Kullanıcı bilgilerini girerek davet gönderin.</p>
              </div>
              <button onClick={() => setIsInviteModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
                <form id="invite-form" onSubmit={handleInviteSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700 flex items-center gap-1">Ad <span className="text-red-500">*</span></label>
                            <Input placeholder="Örn: Ahmet" value={firstName} onChange={e => setFirstName(e.target.value)} required className="bg-gray-50/50" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700 flex items-center gap-1">Soyad <span className="text-red-500">*</span></label>
                            <Input placeholder="Örn: Yılmaz" value={lastName} onChange={e => setLastName(e.target.value)} required className="bg-gray-50/50" />
                        </div>
                        <div className="space-y-1.5 md:col-span-2">
                            <label className="text-sm font-medium text-gray-700 flex items-center gap-1"><Mail size={14} /> E-posta <span className="text-red-500">*</span></label>
                            <Input type="email" placeholder="ornek@sirket.com" value={email} onChange={e => setEmail(e.target.value)} required className="bg-gray-50/50" />
                        </div>
                        <div className="space-y-1.5 md:col-span-2">
                            <label className="text-sm font-medium text-gray-700 flex items-center gap-1"><Briefcase size={14} /> Ünvan <span className="text-red-500">*</span></label>
                            <Input placeholder="Örn: Yazılım Mühendisi" value={jobTitle} onChange={e => setJobTitle(e.target.value)} required className="bg-gray-50/50" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700 flex items-center gap-1"><Clock size={14} /> Günlük Çalışma Saati</label>
                            <Input type="number" min="1" max="8" step="0.5" value={dailyWorkHours} onChange={e => setDailyWorkHours(e.target.value)} required className="bg-gray-50/50" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700 flex items-center gap-1"><Building2 size={14} /> Departman <span className="text-red-500">*</span></label>
                            <select 
                                className="flex h-10 w-full rounded-md border border-input bg-gray-50/50 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                value={departmentId}
                                onChange={e => setDepartmentId(e.target.value ? Number(e.target.value) : '')}
                                required
                            >
                                <option value="">Seçiniz</option>
                                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                        </div>
                        <div className="space-y-1.5 md:col-span-2">
                             <label className="text-sm font-medium text-gray-700 flex items-center gap-1"><Shield size={14} /> Ek Yönetici Rolü (Opsiyonel)</label>
                             <select 
                                className="flex h-10 w-full rounded-md border border-input bg-gray-50/50 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                value={roleId}
                                onChange={e => setRoleId(e.target.value ? Number(e.target.value) : '')}
                            >
                                <option value="">Seçiniz (Varsayılan: Çalışan)</option>
                                {roles.filter(r => ['MANAGER', 'CEO'].includes(r.roleName)).map(r => (
                                    <option key={r.id} value={r.id}>{r.roleName === 'MANAGER' ? 'Yönetici' : r.roleName}</option>
                                ))}
                            </select>
                            <p className="text-xs text-gray-500">
                                💡 <strong>Not:</strong> İnsan Kaynakları departmanı seçilirse otomatik <strong>HR</strong> rolü, 
                                Muhasebe/Finans departmanı seçilirse otomatik <strong>ACCOUNTING</strong> rolü atanır.
                            </p>
                        </div>
                    </div>
                </form>
                
                {inviteError && (
                    <div className="mt-4 p-3 bg-red-50 text-red-700 rounded-md text-sm border border-red-200 flex items-center gap-2">
                        <X size={16} /> {inviteError}
                    </div>
                )}
                {inviteMessage && (
                    <div className="mt-4 p-3 bg-green-50 text-green-700 rounded-md text-sm border border-green-200 flex items-center gap-2">
                         <div className="w-1.5 h-1.5 rounded-full bg-green-600"></div> {inviteMessage}
                    </div>
                )}
            </div>
            
            <div className="p-4 border-t bg-gray-50/50 flex justify-end gap-3">
                <Button variant="outline" type="button" onClick={() => setIsInviteModalOpen(false)}>İptal</Button>
                <Button form="invite-form" type="submit" disabled={inviteLoading} className="bg-blue-600 hover:bg-blue-700">
                    {inviteLoading ? 'Gönderiliyor...' : 'Daveti Gönder'}
                </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
             <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden p-6 text-center space-y-4">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                    <AlertTriangle size={24} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-gray-900">Kullanıcıyı Sil</h3>
                    <p className="text-gray-500 mt-2">
                        <span className="font-semibold text-gray-900">{userToDelete.firstName} {userToDelete.lastName}</span> isimli kullanıcıyı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
                    </p>
                    {deleteError && (
                      <div className="mt-3 bg-red-50 text-red-700 p-3 rounded-md text-sm flex items-center justify-center gap-2">
                        <AlertTriangle size={16} />
                        {deleteError}
                      </div>
                    )}
                </div>
                <div className="flex gap-3 justify-center pt-2">
                    <Button variant="outline" onClick={() => setUserToDelete(null)}>İptal</Button>
                    <Button 
                        onClick={confirmDelete} 
                        disabled={deleteLoading}
                        className="bg-red-600 hover:bg-red-700 text-white"
                    >
                        {deleteLoading ? 'Siliniyor...' : 'Evet, Sil'}
                    </Button>
                </div>
             </div>
        </div>
      )}
    </div>
  )
}
