import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownLeft, ArrowUpLeft, BedDouble, CalendarPlus, ChevronLeft, CircleDollarSign, DoorOpen, UsersRound } from 'lucide-react'
import toast from 'react-hot-toast'
import { useHotelData } from '../context/DataContext'
import { pageConfig } from '../data/pageConfig'
import PageHeader from '../components/common/PageHeader'
import Modal from '../components/common/Modal'
import EntityForm from '../components/common/EntityForm'
import StatusBadge from '../components/common/StatusBadge'
import { useAuth } from '../context/AuthContext'

const currency = new Intl.NumberFormat('ar-SA', { maximumFractionDigits: 0 })
const money = (value) => `${currency.format(value)} ر.س`

function Metric({ label, value, note, icon: Icon, trend, accent }) {
  return <article className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-6">
    <div className="flex items-start justify-between"><span className="text-xs text-muted">{label}</span><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}><Icon size={19} /></span></div>
    <div className="mt-4 flex items-end justify-between gap-2"><strong className="font-display text-[25px] font-semibold tracking-tight text-charcoal">{value}</strong>
      <span className={`mb-1 inline-flex items-center gap-1 text-[10px] ${trend === 'down' ? 'text-[#B46A5E]' : 'text-[#59816A]'}`}>{trend === 'down' ? <ArrowDownLeft size={13} /> : <ArrowUpLeft size={13} />}{note}</span>
    </div>
  </article>
}

export default function Dashboard() {
  const { collections, addRecord } = useHotelData()
  const { isManager, user } = useAuth()
  const [reservationOpen, setReservationOpen] = useState(false)
  const rooms = collections.rooms
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const occupied = new Set(collections.reservations
    .filter((reservation) => reservation.status === 'مقيم حالياً' && reservation.checkIn <= today && reservation.checkOut > today)
    .map((reservation) => reservation.room)).size
  const reserved = rooms.filter((room) => room.status === 'محجوزة').length
  const maintenance = rooms.filter((room) => ['صيانة', 'تنظيف'].includes(room.status)).length
  const available = rooms.filter((room) => room.status === 'متاحة').length
  const roomTotal = rooms.length
  const revenue = collections.payments.filter((payment) => payment.status === 'مكتمل').reduce((sum, payment) => sum + Number(payment.amount), 0)
  const pieData = [
    { name: 'مشغولة', value: occupied, color: '#243D35' },
    { name: 'محجوزة', value: reserved, color: '#92713D' },
    { name: 'متاحة', value: available, color: '#C5A46D' },
    { name: 'صيانة أو تنظيف', value: maintenance, color: '#A5B5A1' },
  ]
  const latest = collections.reservations.slice(0, 5)
  const monthlyRevenue = useMemo(() => {
    const totals = new Map()
    collections.payments.filter((payment) => payment.status === 'مكتمل').forEach((payment) => {
      const date = new Date(`${payment.date}T12:00:00`)
      if (Number.isNaN(date.getTime())) return
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      totals.set(key, (totals.get(key) || 0) + Number(payment.amount || 0))
    })
    return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([key, value]) => ({
      month: new Intl.DateTimeFormat('ar-SA', { month: 'short' }).format(new Date(`${key}-01T12:00:00`)),
      actual: Math.round(value),
    }))
  }, [collections.payments])

  const createReservation = async (values) => {
    try {
      await addRecord('reservations', { ...values, phone: '', payment: 'بانتظار الدفع' })
      toast.success('تم إنشاء الحجز بنجاح')
      setReservationOpen(false)
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'تعذر إنشاء الحجز')
    }
  }

  return <div>
    <PageHeader title={`مرحباً، ${user?.fullName || 'مستخدم النظام'}`} description="إليك ملخص حركة الفندق وأبرز المستجدات لهذا اليوم." />
    <section className="relative mb-7 overflow-hidden rounded-3xl bg-forest text-white shadow-card">
      <div className="absolute inset-0"><img src="https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=85" alt="ردهة فندق دار الضيافة" className="h-full w-full object-cover opacity-35" /><div className="absolute inset-0 bg-gradient-to-l from-forest via-forest/90 to-forest/20" /></div>
      <div className="relative grid min-h-[245px] items-center gap-7 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:p-11">
        <div className="max-w-2xl"><span className="inline-flex rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-[10px] font-medium text-[#E4C995]">ضيافة خمس نجوم · الموسم الشتوي</span>
          <h2 className="mt-4 font-display text-2xl font-semibold leading-relaxed sm:text-[30px]">كل تفاصيل الضيافة،<br className="hidden sm:block" /> في مكان واحد.</h2>
          <p className="mt-2 max-w-xl text-xs leading-6 text-[#D2DDD5] sm:text-sm">تابع الإشغال والحجوزات وتجربة النزلاء بكل سلاسة وأناقة.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => setReservationOpen(true)} className="button-gold"><CalendarPlus size={16} />إنشاء حجز جديد</button>
          <Link to="/rooms" className="button-outline-light"><BedDouble size={16} />عرض الغرف</Link>
        </div>
      </div>
    </section>

    <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <Metric label="إجمالي الحجوزات" value={currency.format(collections.reservations.length)} note="سجلات محفوظة" icon={CalendarPlus} accent="bg-[#F4EFE4] text-[#92713D]" />
      <Metric label="الغرف المتاحة" value={`${currency.format(available)} / ${currency.format(roomTotal)}`} note="جاهزة للاستقبال" icon={DoorOpen} accent="bg-[#EAF1E9] text-forest" />
      <Metric label="الغرف المشغولة" value={currency.format(occupied)} note={`${roomTotal ? Math.round((occupied / roomTotal) * 100) : 0}٪ نسبة الإشغال`} icon={BedDouble} accent="bg-[#F2EEE7] text-[#8A6A39]" />
      <Metric label="إجمالي النزلاء" value={currency.format(collections.guests.length)} note="ملفات مسجلة" icon={UsersRound} accent="bg-[#EEF0F5] text-[#53647E]" />
      {isManager && <Metric label="إجمالي الإيرادات" value={money(revenue)} note="هذا الشهر" icon={CircleDollarSign} accent="bg-[#EAF1E9] text-forest" />}
    </section>

    <section className="mb-8 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
      {isManager && <article className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-display text-sm font-semibold">تحليل الإيرادات</h2><p className="mt-1 text-xs text-muted">الإيرادات الفعلية المسجلة في المدفوعات المكتملة</p></div><span className="rounded-lg bg-[#F7F5EF] px-3 py-2 text-[10px] text-muted">آخر ٦ أشهر</span></div>
        <div className="h-[255px]" dir="ltr"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthlyRevenue} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#243D35" stopOpacity={0.18} /><stop offset="95%" stopColor="#243D35" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid stroke="#EFEEE9" strokeDasharray="4 5" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 11, fill: '#85877F' }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 10, fill: '#85877F' }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value}k`} />
          <Tooltip formatter={(value) => [`${value} ألف ر.س`, 'الإيرادات']} contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #EAE8E0', fontSize: 12 }} />
          <Area type="monotone" dataKey="actual" stroke="#243D35" strokeWidth={2.5} fill="url(#revenueFill)" activeDot={{ r: 5, fill: '#C5A46D', stroke: '#fff', strokeWidth: 2 }} />
        </AreaChart></ResponsiveContainer></div>
        <div className="mt-2 flex gap-5 text-[10px] text-muted"><span className="inline-flex items-center gap-2"><i className="h-0.5 w-4 bg-forest" />الإيرادات الفعلية</span></div>
      </article>}

      <article className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-6">
        <h2 className="font-display text-sm font-semibold">إشغال الغرف</h2><p className="mt-1 text-xs text-muted">حالة الغرف الحالية</p>
        <div className="relative mx-auto mt-3 h-[205px] max-w-[260px]" dir="ltr"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" innerRadius={66} outerRadius={88} paddingAngle={4} stroke="none">{pieData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #EAE8E0', fontSize: 12 }} /></PieChart></ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><strong className="font-display text-2xl">{roomTotal ? Math.round(occupied / roomTotal * 100) : 0}٪</strong><span className="mt-1 text-[10px] text-muted">نسبة الإشغال</span></div>
        </div>
        <div className="space-y-3 border-t border-[#EEECE5] pt-4">{pieData.map((item) => <div key={item.name} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-muted"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />غرف {item.name}</span><strong className="font-medium">{currency.format(item.value)}</strong></div>)}</div>
      </article>
    </section>

    <section className="grid gap-5 xl:grid-cols-[1.5fr_.8fr]">
      <article className="overflow-hidden rounded-2xl border border-[#EAE8E0] bg-white shadow-card">
        <div className="flex items-center justify-between px-5 pb-3 pt-5 sm:px-6"><div><h2 className="font-display text-sm font-semibold">أحدث الحجوزات</h2><p className="mt-1 text-xs text-muted">الحجوزات الأخيرة وحالة الإقامة</p></div><Link to="/reservations" className="inline-flex items-center gap-1 text-xs font-medium text-forest hover:text-[#587466]">عرض الكل<ChevronLeft size={14} /></Link></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[610px] text-right"><thead><tr className="border-y border-[#F0EEE8] bg-[#FAF9F6] text-[10px] text-muted"><th className="px-5 py-3">رقم الحجز</th><th className="px-5 py-3">النزيل</th><th className="px-5 py-3">الغرفة</th><th className="px-5 py-3">الوصول</th><th className="px-5 py-3">الحالة</th><th className="px-5 py-3">الإجمالي</th></tr></thead>
          <tbody>{latest.map((booking) => <tr key={booking.id} className="border-b border-[#F0EEE8] last:border-0"><td className="px-5 py-3.5 text-xs font-medium text-forest">{booking.id}</td><td className="px-5 py-3.5 text-xs">{booking.guest}</td><td className="px-5 py-3.5 text-xs">{booking.room}</td><td className="px-5 py-3.5 text-xs text-muted">{new Intl.DateTimeFormat('ar-SA', { day: 'numeric', month: 'short' }).format(new Date(`${booking.checkIn}T12:00:00`))}</td><td className="px-5 py-3.5"><StatusBadge>{booking.status}</StatusBadge></td><td className="px-5 py-3.5 text-xs font-medium">{money(booking.amount)}</td></tr>)}</tbody>
        </table></div>
      </article>
      <article className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-6">
        <div className="flex items-center justify-between"><div><h2 className="font-display text-sm font-semibold">إجراءات سريعة</h2><p className="mt-1 text-xs text-muted">اختصارات لإدارة يومك</p></div><span className="rounded-xl bg-[#F5F1E8] p-2 text-[#977744]"><UsersRound size={17} /></span></div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {[{ title: 'حجز جديد', to: '/reservations', icon: CalendarPlus }, { title: 'ملف نزيل', to: '/guests', icon: UsersRound }, { title: 'حالة الغرف', to: '/rooms', icon: BedDouble }, ...(isManager ? [{ title: 'المدفوعات', to: '/payments', icon: CircleDollarSign }] : [])].map(({ title, to, icon: Icon }) => <Link key={to + title} to={to} className="group rounded-xl border border-[#EEECE5] p-4 transition hover:border-[#BFCDBF] hover:bg-[#F9FAF7]"><Icon size={17} className="text-forest" /><span className="mt-3 block text-xs font-medium">{title}</span><span className="mt-1 block text-[10px] text-muted group-hover:text-forest">فتح الصفحة ←</span></Link>)}
        </div>
        <div className="mt-4 rounded-xl bg-[#F6F5F0] p-4"><div className="flex items-center justify-between"><span className="text-xs font-medium">النزلاء اليوم</span><span className="text-[10px] text-muted">{collections.reservations.filter((row) => row.checkIn === today).length} وصول متوقع</span></div><p className="mt-2 text-[10px] leading-5 text-muted">تأكد من جاهزية الغرف وتفضيلات الضيوف قبل موعد الوصول.</p></div>
      </article>
    </section>
    {reservationOpen && <Modal title="إنشاء حجز جديد" onClose={() => setReservationOpen(false)}><EntityForm config={pageConfig.reservations} guestRecords={collections.guests} roomRecords={collections.rooms} onSubmit={createReservation} onCancel={() => setReservationOpen(false)} /></Modal>}
  </div>
}
