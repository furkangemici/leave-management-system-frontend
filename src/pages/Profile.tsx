
import { useEffect, useState } from 'react'
import { getMyProfile, updateMyProfile } from '../services/api/employees'
import { changePassword, type ChangePasswordRequest } from '../services/api/auth'
import type { UserResponse } from '../types/user'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Button } from '../components/ui/button'
import { Eye, EyeOff, User, Mail, Briefcase, Phone, MapPin, Lock, Save, ShieldCheck, AlertCircle, CheckCircle2, UserCircle } from 'lucide-react'

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserResponse | null>(null)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [address, setAddress] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [passwordChanging, setPasswordChanging] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  
  // Password visibility state
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const p = await getMyProfile()
        if (!mounted) return
        setProfile(p)
        setPhoneNumber(p.phoneNumber || '')
        setAddress(p.address || '')
      } catch (e: any) {
        setError(e.message || 'Profil yüklenemedi')
      } finally {
        setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  const validatePhoneNumber = (phone: string): boolean => {
    // Turkish phone number regex: +90 5XX XXX XX XX or 05XX XXX XX XX
    const phoneRegex = /^(\+90|0)?5\d{9}$/
    const cleanPhone = phone.replace(/\s/g, '')
    return phoneRegex.test(cleanPhone)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (phoneNumber && !validatePhoneNumber(phoneNumber)) {
      setError('Geçerli bir telefon numarası giriniz (örn: 05XX XXX XX XX)')
      return
    }

    setSaving(true)
    try {
      const updated = await updateMyProfile({ phoneNumber, address })
      setProfile(updated)
      setMessage('Profil başarıyla güncellendi')
      setTimeout(() => setMessage(null), 3000)
    } catch (e: any) {
      setError(e.message || 'Güncellenemedi')
    } finally {
      setSaving(false)
    }
  }

  const validatePassword = (password: string): { valid: boolean; message?: string } => {
    if (password.length < 8) return { valid: false, message: 'Şifre en az 8 karakter olmalıdır' }
    if (!/[A-Z]/.test(password)) return { valid: false, message: 'Şifre en az bir büyük harf içermelidir' }
    if (!/[0-9]/.test(password)) return { valid: false, message: 'Şifre en az bir rakam içermelidir' }
    return { valid: true }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordMessage(null)

    if (newPassword !== confirmNewPassword) {
      setPasswordError('Yeni şifreler eşleşmiyor')
      return
    }

    const validation = validatePassword(newPassword)
    if (!validation.valid) {
      setPasswordError(validation.message || 'Geçersiz şifre')
      return
    }

    setPasswordChanging(true)
    try {
      const request: ChangePasswordRequest = {
        currentPassword,
        newPassword,
        confirmNewPassword: confirmNewPassword
      }
      await changePassword(request)
      setPasswordMessage('Şifreniz başarıyla değiştirildi')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmNewPassword('')
      setTimeout(() => setPasswordMessage(null), 3000)
    } catch (e: any) {
      setPasswordError(e.message || 'Şifre değiştirilemedi')
    } finally {
      setPasswordChanging(false)
    }
  }

  if (loading) return <div className="flex h-screen items-center justify-center text-gray-500">Profil yükleniyor...</div>

  const getInitials = (name: string) => {
      const parts = name.split(' ')
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      return name.slice(0, 2).toUpperCase()
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      <div className="flex items-center space-x-4">
        <div className="p-3 bg-blue-100 rounded-lg text-blue-600">
            <UserCircle size={32} />
        </div>
        <div>
            <h1 className="text-2xl font-bold text-gray-900">Hesap Ayarları</h1>
            <p className="text-gray-500">Kişisel bilgilerinizi ve güvenlik tercihlerinizi yönetin.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Sol Sütun: Profil Kartı */}
        <div className="lg:col-span-1 space-y-6">
            <Card className="border-none shadow-md overflow-hidden bg-white">
                <div className="h-24 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
                <CardContent className="relative pt-0 px-6 pb-6 text-center">
                    <div className="relative -mt-12 mb-4 inline-block">
                        <div className="w-24 h-24 rounded-full border-4 border-white bg-white shadow-sm flex items-center justify-center text-3xl font-bold text-gray-700 mx-auto">
                            {profile ? getInitials(`${profile.firstName} ${profile.lastName}`) : 'U'}
                        </div>
                        <div className="absolute bottom-1 right-1 w-6 h-6 bg-green-500 border-2 border-white rounded-full" title="Çevrimiçi"></div>
                    </div>
                    
                    <h2 className="text-xl font-bold text-gray-900 mb-1">
                        {profile ? `${profile.firstName} ${profile.lastName}` : 'Kullanıcı'}
                    </h2>
                    <p className="text-sm font-medium text-blue-600 bg-blue-50 inline-block px-3 py-1 rounded-full mb-6">
                        {(() => {
                            // UserResponse'dan gelen roller veya fallback olarak tekil rol
                            // Not: Backend güncellendiğinde 'roles' listesi dolu gelecek
                            const roles = profile?.roles || (profile?.role ? [profile.role] : [])
                            
                            if (roles.includes('CEO')) return 'CEO'
                            if (roles.includes('HR') && roles.includes('MANAGER')) return 'İK Yöneticisi'
                            if (roles.includes('MANAGER')) return 'Birim Yöneticisi'
                            if (roles.includes('HR')) return 'İnsan Kaynakları'
                            if (roles.includes('ACCOUNTING')) return 'Muhasebe'
                            if (roles.includes('ADMIN')) return 'Sistem Yöneticisi'
                            
                            return 'Çalışan'
                        })()}
                    </p>

                    <div className="text-left space-y-4 text-sm text-gray-600 border-t pt-6">
                        <div className="flex items-center gap-3">
                            <Mail className="w-4 h-4 text-gray-400" />
                            <span className="truncate">{profile?.email}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <Briefcase className="w-4 h-4 text-gray-400" />
                            <span>{profile?.departmentName || 'Departman Belirtilmemiş'}</span>
                        </div>

                    </div>
                </CardContent>
            </Card>
        </div>

        {/* Sağ Sütun: Formlar */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* Kişisel Bilgiler */}
            <Card className="border-none shadow-sm">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <User className="w-5 h-5 text-blue-600" />
                        Kişisel Bilgiler
                    </CardTitle>
                    <p className="text-sm text-gray-500 mt-1">İletişim ve adres bilgilerinizi güncelleyin.</p>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {message && (
                            <div className="bg-green-50 text-green-700 p-3 rounded-md flex items-center gap-2 text-sm border border-green-200">
                                <CheckCircle2 size={16} /> {message}
                            </div>
                        )}
                        {error && (
                            <div className="bg-red-50 text-red-700 p-3 rounded-md flex items-center gap-2 text-sm border border-red-200">
                                <AlertCircle size={16} /> {error}
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Telefon Numarası</label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <Input 
                                    value={phoneNumber} 
                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                    className="pl-9 bg-gray-50/50" 
                                    placeholder="05XX XXX XX XX"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Adres</label>
                            <div className="relative">
                                <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <Input 
                                    value={address} 
                                    onChange={(e) => setAddress(e.target.value)}
                                    className="pl-9 bg-gray-50/50" 
                                    placeholder="Açık adresiniz..."
                                />
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white min-w-[120px]">
                                {saving ? (
                                    'Kaydediliyor...'
                                ) : (
                                    <>
                                        <Save className="w-4 h-4 mr-2" />
                                        Kaydet
                                    </>
                                )}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {/* Güvenlik */}
            <Card className="border-none shadow-sm">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-indigo-600" />
                        Güvenlik
                    </CardTitle>
                    <p className="text-sm text-gray-500 mt-1">Hesap şifrenizi güncelleyin.</p>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handlePasswordChange} className="space-y-4">
                        {passwordMessage && (
                            <div className="bg-green-50 text-green-700 p-3 rounded-md flex items-center gap-2 text-sm border border-green-200">
                                <CheckCircle2 size={16} /> {passwordMessage}
                            </div>
                        )}
                        {passwordError && (
                            <div className="bg-red-50 text-red-700 p-3 rounded-md flex items-center gap-2 text-sm border border-red-200">
                                <AlertCircle size={16} /> {passwordError}
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Mevcut Şifre</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <Input
                                    type={showCurrentPassword ? "text" : "password"}
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    className="pl-9 pr-10 bg-gray-50/50"
                                    placeholder="••••••••"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                                >
                                    {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Yeni Şifre</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                    <Input
                                        type={showNewPassword ? "text" : "password"}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="pl-9 pr-10 bg-gray-50/50"
                                        placeholder="Min 8 karakter, 1 büyük harf"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                                    >
                                        {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Yeni Şifre (Tekrar)</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                    <Input
                                        type={showConfirmPassword ? "text" : "password"}
                                        value={confirmNewPassword}
                                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                                        className="pl-9 pr-10 bg-gray-50/50"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                                    >
                                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button type="submit" disabled={passwordChanging} className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[120px]">
                                {passwordChanging ? (
                                    'Değiştiriliyor...'
                                ) : (
                                    'Şifreyi Değiştir'
                                )}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

        </div>
      </div>
    </div>
  )
}
