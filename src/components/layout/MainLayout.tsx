import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { useAuthStore } from '../../store/auth.ts'
import { getManagerDashboardRequests, getMyLeaveRequests } from '../../services/api/leaves.ts'
import { getMyProfile } from '../../services/api/employees.ts'
import { LogOut, LayoutDashboard, User, FileText, Users, Building2, Calendar, Briefcase, BarChart3, TrendingUp, Bell } from 'lucide-react'

export default function MainLayout() {
  const navigate = useNavigate()
  const { roles, clear, userEmail, departmentName, firstName, lastName, setUser, token } = useAuthStore()
  const isHR = roles?.includes('HR') || departmentName === 'İnsan Kaynakları'
  const isManager = roles?.includes('MANAGER')
  const isCEO = roles?.includes('CEO')
  const isAccounting = roles?.includes('ACCOUNTING') || departmentName === 'Muhasebe' || departmentName === 'Finans'
  const canSeeReports = isHR || isManager || isCEO

  const handleLogout = () => {
    clear()
    navigate('/login', { replace: true })
  }



  const userRole = (() => {
    if (!roles || roles.length === 0) return 'Çalışan'
    
    // Öncelik Sırası ve Kombinasyonlar
    if (roles.includes('CEO')) return 'CEO'
    if (roles.includes('HR') && roles.includes('MANAGER')) return 'İK Yöneticisi'
    if (roles.includes('MANAGER')) return 'Birim Yöneticisi'
    if (roles.includes('HR')) return 'İnsan Kaynakları'
    if (roles.includes('ACCOUNTING')) return 'Muhasebe'
    if (roles.includes('ADMIN')) return 'Sistem Yöneticisi'
    
    return 'Çalışan'
  })()
  
  const displayName = (firstName && lastName) 
    ? `${firstName} ${lastName}`
    : (userEmail ? userEmail.split('@')[0].split('.').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ') : 'Kullanıcı')
  
  const initial = (firstName && lastName) 
      ? (firstName[0] + lastName[0]).toUpperCase()
      : displayName.charAt(0)

  // Fetch missing user details
  useEffect(() => {
    if (token && (!firstName || !lastName || !departmentName)) {
        getMyProfile().then(user => {
            setUser({ 
                firstName: user.firstName, 
                lastName: user.lastName, 
                departmentName: user.departmentName || undefined 
            })
        }).catch(() => {
            // ignore error
        })
    }
  }, [token, firstName, lastName])

  // Notifications Logic
  type NotificationItem = {
    id: string
    message: string
    route: string
  }
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [showNotifications, setShowNotifications] = useState(false)
  const notificationRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const checkNotifications = async () => {
      const msgs: NotificationItem[] = []
      const readIds = JSON.parse(localStorage.getItem('read_notifications') || '[]')
      
      // Yöneticiler için bekleyen talep kontrolü
      if (isManager || isHR || isCEO) {
         try {
           const pending = await getManagerDashboardRequests()
           
           // Her bekleyen talep için ayrı bildirim oluştur (en fazla 3 tane göster)
           pending.slice(0, 3).forEach(request => {
             const notifId = `pending_approval_${request.leaveRequestId}`
             
             if (!readIds.includes(notifId)) {
                const employeeName = request.employeeFullName
                const leaveType = request.leaveTypeName
                
                msgs.push({
                  id: notifId,
                  message: `${employeeName} - ${leaveType} onayınızı bekliyor.`,
                  route: `/manager/dashboard?requestId=${request.leaveRequestId}`
                })
             }
           })
         } catch {}
      }
  
      // Herkes için talep durumu kontrolü
      try {
          const myRequests = await getMyLeaveRequests()
          if (myRequests.length > 0) {
            // Onaylanmış, Reddedilmiş veya İK Onaylı olanları filtrele
            const meaningful = myRequests.filter(r => 
               ['APPROVED', 'REJECTED', 'APPROVED_HR'].includes(r.status)
            )

            // Tarihe göre sırala (en yeni en üstte) - createdAt kullanıyoruz
            meaningful.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            
            // Okunmamış olanları ekle (En fazla 5 tane)
            meaningful.slice(0, 5).forEach(req => {
                const notifId = `my_request_${req.id}_${req.status}`
                if (!readIds.includes(notifId)) {
                  let msg = ''
                  if (req.status === 'APPROVED') msg = `"${req.leaveTypeName}" talebiniz onaylandı.`
                  else if (req.status === 'REJECTED') msg = `"${req.leaveTypeName}" talebiniz reddedildi.`
                  else if (req.status === 'APPROVED_HR') msg = `"${req.leaveTypeName}" talebiniz İK tarafından onaylandı.`
                  
                  if (msg && !msgs.some(m => m.id === notifId)) {
                    msgs.push({ id: notifId, message: msg, route: '/leave-requests' })
                  }
                }
            })
          }
      } catch {}
  
      setNotifications(msgs)
    }
    
    // İlk kontrolü hemen yap
    checkNotifications()
    
    // Her 30 saniyede bir kontrol et (polling)
    const pollInterval = setInterval(() => {
      checkNotifications()
    }, 30000) // 30 saniye

    // Click outside to close
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    
    // Cleanup
    return () => {
      clearInterval(pollInterval)
      document.removeEventListener('mousedown', handleClickOutside)
    }

  }, [isManager, isHR, isCEO])

  const handleNotificationClick = (notif: NotificationItem) => {
    // Okundu olarak işaretle
    const readIds = JSON.parse(localStorage.getItem('read_notifications') || '[]')
    if (!readIds.includes(notif.id)) {
      readIds.push(notif.id)
      localStorage.setItem('read_notifications', JSON.stringify(readIds))
    }
    
    // UI'dan kaldır
    setNotifications(prev => prev.filter(n => n.id !== notif.id))
    setShowNotifications(false)
    
    // Yönlendir
    navigate(notif.route)
  }

  return (
    <div className="min-h-full flex bg-muted">
      <aside className="w-64 shrink-0 border-r border-border/80 bg-gradient-to-b from-white to-muted/40 flex flex-col">
        <div className="h-16 flex items-center gap-3 px-4 border-b border-border/80">
          <img src="/logo.png" alt="ÇözümTR" className="w-10 h-10 object-contain" />
          <Link to="/dashboard" className="leading-tight">
            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">Çözüm TR</div>
            <div className="text-base font-bold tracking-tight text-gray-900">İzin Yönetimi</div>
          </Link>
        </div>
        <nav className="p-2 space-y-1">
          <NavItem to="/dashboard" icon={<LayoutDashboard size={18} />}>Dashboard</NavItem>
          <NavItem to="/leave-requests" icon={<FileText size={18} />}>İzin Taleplerim</NavItem>
          <NavItem to="/profile" icon={<User size={18} />}>Profil</NavItem>
          
          {(isManager || isHR || isCEO) && (
            <>
              <NavItem to="/manager/dashboard" icon={<Briefcase size={18} />}>Yönetici Paneli</NavItem>
              {isManager && (
                <NavItem to="/manager/sprints" icon={<Calendar size={18} />}>Sprint Yönetimi</NavItem>
              )}
            </>
          )}
          
          {isHR && (
            <>
              <div className="px-3 pt-4 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                İK Yönetimi
              </div>
              <NavItem to="/admin/users" icon={<Users size={18} />}>Kullanıcılar</NavItem>
              <NavItem to="/hr/departments" icon={<Building2 size={18} />}>Departmanlar</NavItem>
              <NavItem to="/hr/leave-types" icon={<FileText size={18} />}>İzin Türleri</NavItem>
              <NavItem to="/hr/public-holidays" icon={<Calendar size={18} />}>Resmi Tatiller</NavItem>
            </>
          )}
          
          
          {(canSeeReports || isAccounting) && (
            <>
              <div className="px-3 pt-4 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                Raporlar
              </div>
              {canSeeReports && (
                <NavItem to="/reports/sprint-overlap" icon={<TrendingUp size={18} />}>Sprint Çakışma</NavItem>
              )}
              {isAccounting && (
                <NavItem to="/reports/accounting" icon={<BarChart3 size={18} />}>Muhasebe Raporu</NavItem>
              )}
            </>
          )}
        </nav>

        <div className="p-4 border-t border-border/50 mt-4">
          <button 
            onClick={handleLogout} 
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors font-medium"
          >
            <LogOut size={18} />
            Çıkış Yap
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur border-b border-border/80 flex items-center justify-end px-6 gap-6 relative z-10">
          {/* Notifications */}
          <div className="relative" ref={notificationRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 hover:bg-gray-100 rounded-full transition-colors outline-none"
            >
              <Bell className="text-gray-500" size={20} />
              {notifications.length > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
              )}
            </button>

            {/* Bildirim Paneli */}
            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-lg shadow-2xl border border-gray-200 p-4 z-50 animate-in fade-in slide-in-from-top-2">
                 <div className="flex justify-between items-center mb-3">
                   <h3 className="font-bold text-gray-800">Bildirimler</h3>
                   {notifications.length > 0 && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">{notifications.length} Yeni</span>}
                 </div>
                 <div className="space-y-3 max-h-64 overflow-y-auto">
                   {notifications.length === 0 ? (
                     <p className="text-sm text-gray-500 text-center py-4">Yeni bildiriminiz yok.</p>
                   ) : (
                     notifications.map((notif) => (
                       <div 
                         key={notif.id} 
                         onClick={() => handleNotificationClick(notif)}
                         className="bg-blue-50/50 p-3 rounded-md border border-blue-100 text-sm text-gray-700 relative pl-4 cursor-pointer hover:bg-blue-100/50 transition-colors"
                       >
                         <div className="absolute left-0 top-3 w-1 h-8 bg-blue-500 rounded-r"></div>
                         {notif.message}
                       </div>
                     ))
                   )}
                 </div>
              </div>
            )}
          </div>
          
          <div className="h-8 w-px bg-gray-200"></div>

          {/* Profile Link */}
          <Link to="/profile" className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-1.5 rounded-lg transition-colors group">
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">{displayName}</div>
              <div className="text-xs text-gray-500">{userRole}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold border border-blue-200 shadow-sm group-hover:border-blue-300 transition-colors">
              {initial}
            </div>
          </Link>
        </header>
        <main className="p-6">
          <div className="container-app">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

function NavItem({ to, icon, children }: { to: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
          isActive
            ? 'bg-white text-primary shadow-sm border border-border/70'
            : 'text-gray-700 hover:bg-white/70 hover:text-gray-900'
        }`
      }
    >
      {icon}
      <span>{children}</span>
    </NavLink>
  )
}
