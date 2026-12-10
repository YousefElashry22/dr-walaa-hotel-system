import { useState } from 'react'
import { Bell, CalendarDays, ChevronDown, Menu, Search } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/AuthContext'

const routeNames = {
  '/': 'الرئيسية', '/reservations': 'الحجوزات', '/guests': 'النزلاء', '/rooms': 'الغرف', '/room-types': 'أنواع الغرف',
  '/employees': 'الموظفون', '/services': 'الخدمات', '/payments': 'المدفوعات', '/reports': 'التقارير', '/settings': 'الإعدادات',
}

export default function Topbar({ onMenu }) {
  const { user, isManager, logout } = useAuth()
  const [search, setSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const title = routeNames[location.pathname] || 'الرئيسية'
  const today = new Intl.DateTimeFormat('ar-SA', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
  const submitSearch = (event) => {
    event.preventDefault()
    if (!search.trim()) return
    navigate(`/reservations?search=${encodeURIComponent(search.trim())}`)
    toast.success('تم البحث في الحجوزات')
  }

  return <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-4 border-b border-[#EAE8E0] bg-ivory/95 px-4 backdrop-blur-md sm:px-7 lg:px-9">
    <div className="flex min-w-0 items-center gap-3">
      <button className="icon-button lg:hidden" onClick={onMenu} aria-label="فتح القائمة"><Menu size={19} /></button>
      <div className="min-w-0"><div className="hidden items-center gap-2 text-xs text-muted sm:flex"><span>دار الضيافة</span><span className="text-[#B6B4AC]">/</span><span className="font-medium text-charcoal">{title}</span></div>
        <p className="mt-1 truncate font-display text-sm font-semibold text-charcoal sm:hidden">{title}</p>
      </div>
    </div>
    <div className="flex items-center gap-2 sm:gap-3">
      <form className="relative hidden w-[min(27vw,300px)] md:block" onSubmit={submitSearch}>
        <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث عن نزيل أو حجز..." className="form-input !h-10 !border-[#E8E5DC] !bg-white pr-9 text-xs" aria-label="بحث شامل" />
      </form>
      <div className="hidden items-center gap-2 rounded-xl border border-[#E9E6DE] bg-white px-3 py-2 text-xs text-muted xl:flex"><CalendarDays size={15} className="text-forest" /><span>{today}</span></div>
      <div className="relative">
        <button className="icon-button relative" onClick={() => { setNotificationsOpen(!notificationsOpen); setProfileOpen(false) }} aria-label="التنبيهات">
          <Bell size={18} /><span className="absolute -left-0.5 -top-0.5 h-2 w-2 rounded-full border border-ivory bg-[#C56F54]" />
        </button>
        {notificationsOpen && <div className="absolute left-0 top-12 z-50 w-72 rounded-2xl border border-[#EAE8E0] bg-white p-4 shadow-xl"><div className="mb-3 flex items-center justify-between"><strong className="text-sm">التنبيهات</strong><span className="rounded-full bg-[#F7F0E3] px-2 py-1 text-[10px] text-[#8D6C38]">٣ جديدة</span></div>
          <p className="border-t border-[#F0EEE8] py-3 text-xs leading-5 text-charcoal">وصول النزيل طارق المنصور إلى جناح ٨٠١.</p><p className="border-t border-[#F0EEE8] py-3 text-xs leading-5 text-charcoal">حجز جديد بانتظار تأكيد الدفع.</p><p className="border-t border-[#F0EEE8] pt-3 text-xs leading-5 text-charcoal">موعد صيانة الغرفة ٢١٨ اليوم.</p>
        </div>}
      </div>
      <div className="relative">
        <button className="flex items-center gap-2 rounded-full border border-[#E9E6DE] bg-white p-1.5 pl-2.5 transition hover:bg-[#F9F8F5]" onClick={() => { setProfileOpen(!profileOpen); setNotificationsOpen(false) }} aria-label="قائمة حساب المستخدم">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DDE6DC] font-display text-xs font-semibold text-forest">{String(user?.fullName || 'م').charAt(0)}</span>
          <span className="hidden text-right xl:block"><strong className="block text-[11px] font-semibold text-charcoal">{user?.fullName || 'مستخدم النظام'}</strong><small className="text-[9px] text-muted">{isManager ? 'مدير الفندق' : 'موظف الاستقبال'}</small></span><ChevronDown size={14} className="hidden text-muted xl:block" />
        </button>
        {profileOpen && <div className="absolute left-0 top-12 z-50 w-44 rounded-xl border border-[#EAE8E0] bg-white p-2 shadow-xl"><button className="w-full rounded-lg px-3 py-2 text-right text-xs hover:bg-ivory" onClick={() => navigate('/settings')}>إعدادات الحساب</button><button className="w-full rounded-lg px-3 py-2 text-right text-xs hover:bg-ivory" onClick={() => { logout(); navigate('/login', { replace: true }) }}>تسجيل الخروج</button></div>}
      </div>
    </div>
  </header>
}
