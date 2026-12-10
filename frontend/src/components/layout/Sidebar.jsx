import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { BedDouble, BriefcaseBusiness, ChartNoAxesCombined, ChevronRight, CreditCard, Grid2X2, House, Menu, Settings, Sparkles, Users, WalletCards, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const links = [
  { to: '/', label: 'الرئيسية', icon: House, end: true },
  { to: '/reservations', label: 'الحجوزات', icon: Grid2X2 },
  { to: '/guests', label: 'النزلاء', icon: Users },
  { to: '/rooms', label: 'الغرف', icon: BedDouble },
  { to: '/room-types', label: 'أنواع الغرف', icon: Sparkles },
  { to: '/employees', label: 'الموظفون', icon: BriefcaseBusiness },
  { to: '/services', label: 'الخدمات', icon: Sparkles },
  { to: '/payments', label: 'المدفوعات', icon: CreditCard },
  { to: '/reports', label: 'التقارير', icon: ChartNoAxesCombined },
  { to: '/settings', label: 'الإعدادات', icon: Settings },
]

export default function Sidebar({ mobileOpen, setMobileOpen }) {
  const [collapsed, setCollapsed] = useState(false)
  const { user, isManager, logout } = useAuth()
  const visibleLinks = links.filter(({ to }) =>
    isManager || !['/employees', '/payments', '/reports'].includes(to),
  )
  return <>
    {mobileOpen && <button className="fixed inset-0 z-40 bg-black/45 lg:hidden" aria-label="إغلاق القائمة" onClick={() => setMobileOpen(false)} />}
    <aside className={`fixed inset-y-0 right-0 z-50 flex w-[270px] flex-col bg-forest text-white transition-all duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${collapsed ? 'lg:w-[82px]' : 'lg:w-[270px]'} ${mobileOpen ? 'translate-x-0' : 'translate-x-full'}`}>
      <div className="flex h-[84px] items-center justify-between border-b border-white/10 px-5">
        <NavLink to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 overflow-hidden">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/60 bg-white/5 text-gold"><span className="font-display text-xl">د</span></span>
          {!collapsed && <span className="whitespace-nowrap"><strong className="block font-display text-sm font-semibold">دار الضيافة</strong><small className="mt-1 block text-[10px] text-[#BDCCC2]">نظام إدارة الفنادق</small></span>}
        </NavLink>
        <button className="hidden rounded-lg p-2 text-[#C5D1C9] hover:bg-white/10 lg:block" aria-label={collapsed ? 'توسيع القائمة' : 'طي القائمة'} onClick={() => setCollapsed(!collapsed)}><ChevronRight size={18} className={`transition-transform ${collapsed ? 'rotate-180' : ''}`} /></button>
        <button className="rounded-lg p-2 text-[#C5D1C9] hover:bg-white/10 lg:hidden" aria-label="إغلاق القائمة" onClick={() => setMobileOpen(false)}><X size={18} /></button>
      </div>
      <div className="px-5 pb-2 pt-7"><p className={`text-[10px] font-semibold tracking-[.15em] text-[#91A79B] ${collapsed ? 'lg:hidden' : ''}`}>القائمة الرئيسية</p></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-5">
        {visibleLinks.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} title={collapsed ? label : undefined} onClick={() => setMobileOpen(false)}
          className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] transition-colors ${isActive ? 'bg-[#38564A] text-white shadow-inner' : 'text-[#CBD5CE] hover:bg-white/[.07] hover:text-white'} ${collapsed ? 'lg:justify-center lg:px-0' : ''}`}>
          {({ isActive }) => <><Icon size={18} strokeWidth={isActive ? 2 : 1.7} className={isActive ? 'text-gold' : 'text-[#A8B9AE] group-hover:text-white'} /> <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>{isActive && !collapsed && <span className="mr-auto h-1.5 w-1.5 rounded-full bg-gold" />}</>}
        </NavLink>)}
      </nav>
      {!collapsed && <div className="m-4 rounded-xl border border-white/10 bg-white/[.055] p-4">
        <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#89B39C]" /><span className="text-xs font-semibold">{user?.fullName || 'مستخدم النظام'}</span></div>
        <p className="mt-2 text-[10px] text-[#AFC1B5]">{isManager ? 'مدير النظام · نشط' : 'موظف الاستقبال · نشط'}</p>
        <button className="mt-3 w-full rounded-lg border border-white/10 py-2 text-[10px] text-[#C8D4CC] hover:bg-white/10" onClick={logout}>تسجيل الخروج</button>
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] text-[#AFC1B5]"><span>نسبة الإشغال اليوم</span><strong className="text-gold">٦٥٪</strong></div>
      </div>}
      {collapsed && <button className="mx-auto mb-4 hidden rounded-lg p-3 text-[#C5D1C9] hover:bg-white/10 lg:block" onClick={() => setCollapsed(false)} aria-label="توسيع القائمة"><Menu size={18} /></button>}
    </aside>
  </>
}
