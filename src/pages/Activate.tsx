import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Lock, CheckCircle2, AlertCircle, ArrowRight, Calendar } from 'lucide-react'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { activate } from '../services/api/auth'
import { useAuthStore } from '../store/auth'

export default function ActivatePage() {
  const navigate = useNavigate()
  const { inviteToken } = useParams()
  const [params] = useSearchParams()
  const token = useMemo(() => params.get('token') || inviteToken || '', [params, inviteToken])

  const setAuth = useAuthStore((s) => s.setAuth)

  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Şifre kuralları kontrolü için
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password)
  }
  
  const isPasswordValid = Object.values(checks).every(Boolean)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!token) {
      setError('Aktivasyon anahtarı (token) bulunamadı. Lütfen e-postadaki linke tekrar tıklayın.')
      return
    }

    if (password !== passwordConfirm) {
      setError('Girdiğiniz şifreler birbiriyle eşleşmiyor.')
      return
    }

    if (!isPasswordValid) {
      setError('Lütfen şifre kurallarına uyunuz.')
      return
    }

    setLoading(true)
    try {
      const res = await activate({ token, password, passwordConfirm })
      setAuth({ 
        token: res.token, 
        userId: res.userId, 
        userEmail: res.userEmail, 
        roles: res.roles,
        departmentName: res.departmentName
      })
      // Başarılı olursa dashboard'a yönlendir
      navigate('/dashboard', { replace: true })
    } catch (err: any) {
      setError(err.message || 'Aktivasyon işlemi başarısız oldu. Linkin süresi dolmuş olabilir.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-4 relative overflow-hidden">
      {/* Background decoration matching Login theme */}
      <div className="absolute inset-0 z-0 text-slate-900/5">
         <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=2069&auto=format&fit=crop')] bg-cover bg-center opacity-[0.02]"></div>
         <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[#1a56db] blur-[120px] opacity-[0.08]" />
         <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-[#1a56db] blur-[120px] opacity-[0.08]" />
      </div>

      <div className="w-full max-w-[440px] bg-white rounded-3xl shadow-2xl shadow-blue-900/10 overflow-hidden relative z-10 border border-gray-100 animate-in fade-in zoom-in duration-300">
        
        {/* Header Section */}
        <div className="bg-[#1a56db] p-8 text-center relative overflow-hidden">
           {/* Abstract shapes overlay */}
           <div className="absolute inset-0 bg-gradient-to-tr from-[#1a56db] to-[#2563eb]" />
           <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
           <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
           
           <div className="relative z-10">
               <div className="w-16 h-16 mx-auto bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center mb-4 shadow-lg ring-1 ring-white/30 text-white">
                    <Lock size={28} />
               </div>
               <h1 className="text-2xl font-bold text-white tracking-tight">Hesap Aktivasyonu</h1>
               <p className="text-blue-100/90 text-sm mt-2 font-medium">Hesabınızı güvene almak için güçlü bir şifre belirleyin.</p>
           </div>
        </div>

        <div className="p-8 pt-10">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Password Input */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 ml-1">Yeni Şifre</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1a56db] transition-colors">
                    <Lock size={20} />
                </div>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-12 pr-12 h-12 bg-gray-50/50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-[#1a56db] rounded-xl transition-all"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              
              {/* Password Strength Indicators */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-2 mt-3 p-3 bg-gray-50/50 rounded-xl border border-gray-100/50">
                  <div className={`text-xs flex items-center gap-1.5 font-medium transition-colors ${checks.length ? 'text-green-600' : 'text-gray-400'}`}>
                      <CheckCircle2 size={14} className={checks.length ? "text-green-500" : "text-gray-300"} /> Min. 8 karakter
                  </div>
                  <div className={`text-xs flex items-center gap-1.5 font-medium transition-colors ${checks.upper ? 'text-green-600' : 'text-gray-400'}`}>
                      <CheckCircle2 size={14} className={checks.upper ? "text-green-500" : "text-gray-300"} /> 1 Büyük harf
                  </div>
                  <div className={`text-xs flex items-center gap-1.5 font-medium transition-colors ${checks.lower ? 'text-green-600' : 'text-gray-400'}`}>
                      <CheckCircle2 size={14} className={checks.lower ? "text-green-500" : "text-gray-300"} /> 1 Küçük harf
                  </div>
                  <div className={`text-xs flex items-center gap-1.5 font-medium transition-colors ${checks.number ? 'text-green-600' : 'text-gray-400'}`}>
                      <CheckCircle2 size={14} className={checks.number ? "text-green-500" : "text-gray-300"} /> 1 Rakam
                  </div>
              </div>
            </div>

            {/* Password Confirm Input */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 ml-1">Şifre Tekrar</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1a56db] transition-colors">
                    <Lock size={20} />
                </div>
                <Input
                  type={showPasswordConfirm ? 'text' : 'password'}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  className="pl-12 pr-12 h-12 bg-gray-50/50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-[#1a56db] rounded-xl transition-all"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPasswordConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-100 text-red-600 text-sm rounded-xl flex items-start gap-3 animate-in slide-in-from-top-2">
                <AlertCircle size={20} className="shrink-0 mt-0.5" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            <Button 
                type="submit" 
                className="w-full h-12 bg-[#1a56db] hover:bg-[#1546b3] text-white font-bold rounded-xl shadow-lg shadow-blue-600/20 transition-all active:scale-[0.98] text-[15px]" 
                disabled={loading || !isPasswordValid || !password || password !== passwordConfirm}
            >
              {loading ? (
                  <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Aktifleştiriliyor...
                  </div>
              ) : (
                  <div className="flex items-center gap-2">
                      Hesabı Aktifleştir <ArrowRight size={18} />
                  </div>
              )}
            </Button>
            
            <div className="text-center pt-2">
                <button type="button" onClick={() => navigate('/login')} className="text-sm text-gray-500 hover:text-[#1a56db] transition-colors font-medium">
                    Zaten bir hesabınız var mı? <span className="underline decoration-gray-300 underline-offset-4 hover:decoration-[#1a56db]">Giriş Yap</span>
                </button>
            </div>

          </form>
        </div>
      </div>

      <div className="absolute bottom-6 flex items-center justify-center gap-2 text-xs font-medium text-gray-400 opacity-60">
        <Calendar size={14} />
        <span>&copy; {new Date().getFullYear()} Çözüm TR İzin Yönetim Sistemi</span>
      </div>
    </div>
  )
}
