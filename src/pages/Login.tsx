
import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Mail, Lock, ArrowRight, AlertCircle, CheckCircle2, Calendar } from 'lucide-react'
import { login, forgotPassword } from '../services/api/auth'
import { useAuthStore } from '../store/auth'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation() as any
  const from = location.state?.from?.pathname || '/dashboard'
  const fromSearch = location.state?.from?.search || ''
  const setAuth = useAuthStore((s) => s.setAuth)

  const [view, setView] = useState<'login' | 'forgot'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setLoading(true)
    try {
      const res = await login({ email, password })
      setAuth({ 
        token: res.token, 
        userId: res.userId, 
        userEmail: res.userEmail, 
        roles: res.roles,
        departmentName: res.departmentName 
      })
      
      // Kullanıcıyı geldiği sayfaya yönlendir (ProtectedRoute'dan gelen bilgi)
      const redirectPath = from + fromSearch
      navigate(redirectPath, { replace: true })
    } catch (err: any) {
      setError(err.message || 'Giriş yapılamadı. Lütfen bilgilerinizi kontrol edin.')
    } finally {
      setLoading(false)
    }
  }

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    
    if (!resetEmail.trim()) {
       setError('Lütfen e-posta adresinizi girin.')
       return
    }

    setLoading(true)
    try {
      await forgotPassword(resetEmail)
      setInfo('Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.')
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'İşlem başarısız.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex">
      {/* Left Panel (Marketing) */}
      <div className="hidden lg:flex lg:w-[40%] bg-[#1a56db] relative overflow-hidden flex-col p-12 text-white">
          {/* Background overlay/image */}
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=2069&auto=format&fit=crop')] bg-cover bg-center opacity-10 mix-blend-overlay"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#1a56db] via-[#1a56db]/90 to-transparent"></div>
          
          {/* Logo */}
          <div className="relative z-10 flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
                  <Calendar className="text-white" size={24} />
              </div>
              <span className="text-2xl font-bold tracking-tight">çözüm tr</span>
          </div>

          {/* Hero Text */}
          <div className="relative z-10 max-w-2xl flex-1 flex flex-col justify-center">
              <h1 className="text-5xl font-bold leading-tight mb-6">
                  Personel izin <br />
                  süreçlerini <br />
                  modernleştirin.
              </h1>
              <p className="text-lg text-blue-100 leading-relaxed opacity-90">
                  Tüm izin taleplerini, onay süreçlerini ve raporlamaları tek bir 
                  platform üzerinden kolayca yönetin. Verimliliğinizi artırın.
              </p>
          </div>
      </div>

      {/* Right Panel (Form) */}
      <div className="w-full lg:w-[60%] bg-white flex flex-col items-center justify-center p-8 relative">
          <div className="w-full max-w-[520px] space-y-8">
              
              {/* Header */}
              <div className="space-y-2">
                  <h2 className="text-3xl font-bold text-gray-900">
                      {view === 'login' ? 'Hoş Geldiniz' : 'Şifre Sıfırlama'}
                  </h2>
                  <p className="text-gray-500">
                      {view === 'login' ? 'Hesabınıza erişmek için bilgilerinizi girin.' : 'Lütfen e-posta adresinizi girin.'}
                  </p>
              </div>

              {/* Form */}
              {view === 'login' ? (
                  <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="space-y-2">
                          <label className="text-sm font-semibold text-gray-700">E-posta Adresi</label>
                          <div className="relative">
                              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                  <Mail size={20} />
                              </div>
                              <Input 
                                  type="email" 
                                  placeholder="isim@sirket.com"
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  className="pl-12 h-12 bg-gray-50/50 border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 rounded-xl transition-all"
                                  required
                              />
                          </div>
                      </div>

                      <div className="space-y-2">
                          <div className="flex justify-between items-center">
                              <label className="text-sm font-semibold text-gray-700">Şifre</label>
                              <button 
                                  type="button"
                                  onClick={() => {
                                      setView('forgot')
                                      setError(null)
                                      setInfo(null)
                                  }}
                                  className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                              >
                                  Şifremi Unuttum?
                              </button>
                          </div>
                          <div className="relative">
                              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                  <Lock size={20} />
                              </div>
                              <Input 
                                  type={showPassword ? "text" : "password"}
                                  placeholder="••••••••"
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  className="pl-12 pr-12 h-12 bg-gray-50/50 border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 rounded-xl transition-all"
                                  required
                              />
                              <button 
                                  type="button"
                                  onClick={() => setShowPassword(!showPassword)}
                                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                              >
                                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                              </button>
                          </div>
                      </div>

                      <div className="flex items-center gap-2">
                          <input 
                              type="checkbox" 
                              id="remember"
                              checked={rememberMe}
                              onChange={(e) => setRememberMe(e.target.checked)}
                              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <label htmlFor="remember" className="text-sm text-gray-600 cursor-pointer select-none">
                              Beni hatırla
                          </label>
                      </div>

                      {error && (
                          <div className="p-4 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-3 border border-red-100">
                              <AlertCircle size={20} className="shrink-0" />
                              {error}
                          </div>
                      )}

                      <Button 
                          type="submit" 
                          className="w-full h-12 bg-[#1a56db] hover:bg-[#1546b3] text-white font-semibold rounded-xl text-base shadow-lg shadow-blue-600/20 transition-all active:scale-[0.98]"
                          disabled={loading}
                      >
                          {loading ? 'Giriş Yapılıyor...' : (
                              <span className="flex items-center gap-2">
                                  Giriş Yap <ArrowRight size={18} />
                              </span>
                          )}
                      </Button>

                      {/* Google Login Section */}
                      <div className="relative py-2">
                          <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-full border-t border-gray-100"></div>
                          </div>
                          <div className="relative flex justify-center text-xs uppercase bg-white px-4 text-gray-400 font-medium">
                              veya
                          </div>
                      </div>

                      <Button 
                          type="button"
                          variant="outline"
                          className="w-full h-12 bg-white hover:bg-gray-50 text-gray-700 border-gray-200 font-medium shadow-sm transition-all flex items-center justify-center gap-3 rounded-xl active:scale-[0.98]"
                          onClick={() => {
                            // OAuth'a gitmeden önce hedef URL'i kaydet (localStorage kullan - sessionStorage OAuth redirect'te kaybolabilir)
                            const redirectPath = from + fromSearch
                            console.log('🔵 OAuth redirect path:', redirectPath)
                            if (redirectPath !== '/dashboard') {
                              localStorage.setItem('oauth_redirect', redirectPath)
                              console.log('✅ Saved to localStorage:', redirectPath)
                            } else {
                              console.log('⚠️ Default dashboard, not saving')
                            }
                            window.location.href = 'http://localhost:8080/oauth2/authorization/google'
                          }}
                      >
                          <svg className="w-5 h-5" aria-hidden="true" viewBox="0 0 24 24">
                              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                          </svg>
                          Google ile devam et
                      </Button>
                  </form>
              ) : (
                  <form onSubmit={handleForgotSubmit} className="space-y-6">
                      <div className="space-y-2">
                          <label className="text-sm font-semibold text-gray-700">E-posta Adresi</label>
                          <div className="relative">
                              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                  <Mail size={20} />
                              </div>
                              <Input 
                                  type="email" 
                                  placeholder="isim@sirket.com"
                                  value={resetEmail}
                                  onChange={(e) => setResetEmail(e.target.value)}
                                  className="pl-12 h-12 bg-gray-50/50 border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 rounded-xl transition-all"
                                  required
                              />
                          </div>
                      </div>

                      {error && (
                          <div className="p-4 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-3 border border-red-100">
                              <AlertCircle size={20} className="shrink-0" />
                              {error}
                          </div>
                      )}

                      {info && (
                          <div className="p-4 bg-green-50 text-green-600 text-sm rounded-xl flex items-center gap-3 border border-green-100">
                              <CheckCircle2 size={20} className="shrink-0" />
                              {info}
                          </div>
                      )}

                      <div className="space-y-4">
                          <Button 
                              type="submit" 
                              className="w-full h-12 bg-[#1a56db] hover:bg-[#1546b3] text-white font-semibold rounded-xl text-base shadow-lg shadow-blue-600/20 transition-all active:scale-[0.98]"
                              disabled={loading}
                          >
                              {loading ? 'Gönderiliyor...' : 'Sıfırlama Linki Gönder'}
                          </Button>
                          
                          <button 
                              type="button"
                              onClick={() => {
                                  setView('login')
                                  setError(null)
                                  setInfo(null)
                              }}
                              className="w-full text-sm text-gray-500 hover:text-gray-900 font-medium transition-colors"
                          >
                              Giriş ekranına dön
                          </button>
                      </div>
                  </form>
              )}

              {/* Footer Links */}
              <div className="absolute bottom-6 flex gap-6 text-xs text-gray-400 font-medium">
                  <a href="#" className="hover:text-gray-600 transition-colors">Gizlilik Politikası</a>
                  <a href="#" className="hover:text-gray-600 transition-colors">Kullanım Şartları</a>
                  <a href="#" className="hover:text-gray-600 transition-colors">Yardım</a>
              </div>
          </div>
      </div>
    </div>
  )
}
