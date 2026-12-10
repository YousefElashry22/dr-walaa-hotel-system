import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'

export default function Login() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('employee')
  const [managerRegistrationKey, setManagerRegistrationKey] = useState('')

  if (isAuthenticated) return <Navigate to="/" replace />

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      await login(username, password)
      toast.success('تم تسجيل الدخول بنجاح')
      navigate('/', { replace: true })
    } catch (error) {
      toast.error(error.response?.data?.message || 'تعذر تسجيل الدخول')
    } finally {
      setSubmitting(false)
    }
  }

  const register = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      const response = await api.post('/auth/register', {
        username,
        password,
        fullName,
        role,
        ...(role === 'manager' ? { managerRegistrationKey } : {}),
      })
      const { token, user } = response.data.data
      localStorage.setItem('dar-al-diyafa-token', token)
      localStorage.setItem('dar-al-diyafa-user', JSON.stringify(user))
      toast.success('تم إنشاء الحساب بنجاح')
      window.location.assign('/')
    } catch (error) {
      toast.error(error.response?.data?.message || 'تعذر إنشاء الحساب')
    } finally {
      setSubmitting(false)
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-forest px-4 py-10">
    <div className="absolute inset-0 overflow-hidden"><div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(197,164,109,.18),_transparent_35%),linear-gradient(135deg,_rgba(255,255,255,.03),_transparent)]" /></div>
    <section className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white p-6 shadow-2xl sm:p-9">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/40 bg-forest font-display text-2xl text-gold">د</div>
      <div className="mt-5 text-center"><h1 className="font-display text-2xl font-semibold text-charcoal">{mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</h1><p className="mt-2 text-sm text-muted">ادخل إلى نظام إدارة دار الضيافة</p></div>
      <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#F5F4EF] p-1">
        <button type="button" onClick={() => setMode('login')} className={`rounded-lg px-3 py-2 text-xs font-medium ${mode === 'login' ? 'bg-white text-forest shadow-sm' : 'text-muted'}`}>تسجيل الدخول</button>
        <button type="button" onClick={() => setMode('register')} className={`rounded-lg px-3 py-2 text-xs font-medium ${mode === 'register' ? 'bg-white text-forest shadow-sm' : 'text-muted'}`}>إنشاء حساب</button>
      </div>
      <form className="mt-6 space-y-5" onSubmit={mode === 'login' ? submit : register}>
        {mode === 'register' && <label className="form-label"><span>الاسم الكامل</span><div className="relative"><ShieldCheck size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" /><input className="form-input !pr-10" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></div></label>}
        <label className="form-label"><span>اسم المستخدم</span><div className="relative"><UserRound size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" /><input dir="ltr" className="form-input !pl-10 !pr-10 text-left" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required /></div></label>
        <label className="form-label"><span>كلمة المرور</span><div className="relative"><LockKeyhole size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" /><input dir="ltr" className="form-input !px-10 text-left" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} minLength={mode === 'register' ? 8 : undefined} required /><button type="button" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
        {mode === 'register' && <label className="form-label"><span>نوع الحساب</span><select className="form-input" value={role} onChange={(event) => setRole(event.target.value)}><option value="employee">موظف</option><option value="manager">مدير</option></select></label>}
        {mode === 'register' && role === 'manager' && <label className="form-label"><span>مفتاح إنشاء حساب المدير</span><input dir="ltr" className="form-input text-left" type="password" autoComplete="off" value={managerRegistrationKey} onChange={(event) => setManagerRegistrationKey(event.target.value)} required /></label>}
        <button type="submit" disabled={submitting} className="button-primary w-full justify-center !h-12">{submitting ? 'جاري التنفيذ...' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}</button>
      </form>
    </section>
  </main>
}
