
import { useEffect, useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import { getMyProfile } from '../services/api/employees'

export default function OAuth2Callback() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [error, setError] = useState<string | null>(null)
  const redirectHandled = useRef(false) // Prevent double redirect

  useEffect(() => {
    const token = searchParams.get('token')
    const errorParam = searchParams.get('error')

    if (errorParam) {
      navigate('/login?error=Google ile giriş başarısız')
      return
    }

    if (!token) {
      navigate('/login?error=Token bulunamadı')
      return
    }

    const handleCallback = async () => {
      // Prevent double execution (React Strict Mode)
      if (redirectHandled.current) {
        console.log('⏭️ Redirect already handled, skipping')
        return
      }
      redirectHandled.current = true

      try {
        // 1. Geçici olarak token'ı set et ki request atabilsin
        setAuth({
          token,
          userId: 0, // Geçici
          userEmail: '',
          roles: [],
          departmentName: ''
        })

        // 2. Profil bilgilerini çek
        const profile = await getMyProfile()

        // 3. Store'u gerçek bilgilerle güncelle
        setAuth({
          token,
          userId: profile.id,
          userEmail: profile.email,
          roles: profile.roles || [],
          departmentName: profile.departmentName || ''
        })

        // 4. Kaydedilmiş redirect path varsa oraya, yoksa dashboard'a yönlendir
        const savedRedirect = localStorage.getItem('oauth_redirect')
        console.log('🔍 Checking localStorage for redirect:', savedRedirect)
        if (savedRedirect) {
          localStorage.removeItem('oauth_redirect')
          console.log('✅ Redirecting to saved path:', savedRedirect)
          navigate(savedRedirect, { replace: true })
        } else {
          console.log('⚠️ No saved redirect, going to dashboard')
          navigate('/dashboard', { replace: true })
        }
      } catch (err: any) {
        console.error('Login Callback Error:', err)
        setError('Oturum bilgileri alınamadı.')
        // Hata durumunda login'e dön
        setTimeout(() => navigate('/login'), 3000)
      }
    }

    handleCallback()
  }, [searchParams, navigate, setAuth])

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-red-50 text-red-700">
        <div className="text-center">
          <h2 className="text-lg font-bold">Giriş Başarısız</h2>
          <p>{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <h2 className="text-xl font-semibold text-gray-700">Giriş yapılıyor...</h2>
        <p className="text-gray-500">Lütfen bekleyin, bilgileriniz doğrulanıyor.</p>
      </div>
    </div>
  )
}
