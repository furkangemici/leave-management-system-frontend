import { Navigate, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuthStore } from '../store/auth.ts'

interface Props {
  children: ReactNode
  allowedRoles?: string[]
}

export default function ProtectedRoute({ children, allowedRoles }: Props) {
  const token = useAuthStore((s) => s.token)
  const roles = useAuthStore((s) => s.roles)
  const location = useLocation()
  const departmentName = useAuthStore((s) => s.departmentName)

  if (!token) {
    // URL parametrelerini koru (örn: ?requestId=1)
    const searchParams = location.search
    return <Navigate to={`/login${searchParams}`} state={{ from: location }} replace />
  }

  if (allowedRoles && allowedRoles.length > 0) {
    let hasRole = roles?.some((r) => allowedRoles.includes(r))
    
    // Yöneticiler veya İlgili departman çalışanları Muhasebe raporlarını görebilmeli
    if (!hasRole && allowedRoles.includes('ACCOUNTING')) {
       if (departmentName === 'Muhasebe' || departmentName === 'Finans') {
          hasRole = true;
       }
    }

    // İK departmanındakiler İK sayfalarını görebilmeli
    if (!hasRole && allowedRoles.includes('HR')) {
        if (departmentName === 'İnsan Kaynakları') {
            hasRole = true;
        }
    }

    if (!hasRole) {
      return <Navigate to="/dashboard" replace />
    }
  }

  return <>{children}</>
}
