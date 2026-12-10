import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { TrendingUp } from 'lucide-react'
import toast from 'react-hot-toast'
import { useHotelData } from '../context/DataContext'
import PageHeader from '../components/common/PageHeader'

const colors = ['#243D35', '#C5A46D', '#A5B5A1', '#D6BCA0']
const periodStart = (period) => {
  const now = new Date()
  if (period === 'هذا العام') return `${now.getFullYear()}-01-01`
  const start = new Date(now.getFullYear(), now.getMonth() - (period === 'آخر ٣ أشهر' ? 2 : 0), 1)
  return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-01`
}

const localDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export default function Reports() {
  const { collections } = useHotelData()
  const [period, setPeriod] = useState('هذا العام')
  const roomTypes = useMemo(() => {
    const counts = collections.rooms.reduce((result, room) => {
      result[room.type] = (result[room.type] || 0) + 1
      return result
    }, {})
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [collections.rooms])
  const startDate = periodStart(period)
  const endDate = localDate(new Date())
  const periodPayments = collections.payments.filter((payment) => payment.status === 'مكتمل' && payment.date >= startDate && payment.date <= endDate)
  const periodReservations = collections.reservations.filter((reservation) => reservation.checkIn >= startDate && reservation.checkIn <= endDate)
  const totalRevenue = periodPayments.reduce((sum, payment) => sum + Number(payment.amount), 0)
  const monthlyRevenue = useMemo(() => {
    const totals = new Map()
    periodPayments.forEach((payment) => {
      const date = new Date(`${payment.date}T12:00:00`)
      if (Number.isNaN(date.getTime())) return
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      totals.set(key, (totals.get(key) || 0) + Number(payment.amount || 0))
    })
    return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([key, value]) => ({
      month: new Intl.DateTimeFormat('ar-SA', { month: 'short' }).format(new Date(`${key}-01T12:00:00`)),
      actual: value,
    }))
  }, [periodPayments])
  const exportReport = () => {
    const rows = [['رقم الحجز', 'النزيل', 'الغرفة', 'الوصول', 'المغادرة', 'الإجمالي', 'الحالة'], ...collections.reservations.map((item) => [item.id, item.guest, item.room, item.checkIn, item.checkOut, item.amount, item.status])]
    const csvCell = (field) => {
      const value = String(field ?? '')
      const safeValue = /^[\u0000-\u0020]*[=+\-@]/.test(value) ? `'${value}` : value
      return `"${safeValue.replaceAll('"', '""')}"`
    }
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = 'dar-al-diyafa-report.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 0)
    toast.success('تم تنزيل التقرير')
  }
  return <div>
    <PageHeader title="التقارير والتحليلات" description="قراءة واضحة لأداء الفندق ومؤشرات التشغيل." actionLabel="تصدير التقرير" onAction={exportReport} />
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAE8E0] bg-white p-4 shadow-card">
      <div><p className="text-xs font-semibold">الفترة الزمنية</p><p className="mt-1 text-[10px] text-muted">اختر الفترة التي تريد مراجعة أدائها</p></div>
      <select className="form-input w-auto min-w-40" value={period} onChange={(event) => setPeriod(event.target.value)}><option>هذا الشهر</option><option>آخر ٣ أشهر</option><option>هذا العام</option></select>
    </div>
    <section className="mb-6 grid gap-4 sm:grid-cols-3">
      {[['إجمالي الإيرادات', `${new Intl.NumberFormat('ar-SA').format(totalRevenue)} ر.س`, 'للفترة المحددة'], ['عدد الحجوزات', new Intl.NumberFormat('ar-SA').format(periodReservations.length), 'حجوزات الوصول للفترة'], ['متوسط سعر الحجز', `${new Intl.NumberFormat('ar-SA').format(periodReservations.length ? Math.round(periodReservations.reduce((n, item) => n + Number(item.amount), 0) / periodReservations.length) : 0)} ر.س`, 'لكل إقامة في الفترة']].map(([label, value, note]) => <article key={label} className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card"><p className="text-xs text-muted">{label}</p><p className="mt-3 font-display text-xl font-semibold">{value}</p><p className="mt-1 text-[10px] text-muted">{note}</p></article>)}
    </section>
    <section className="grid gap-5 lg:grid-cols-2">
      <article className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-6"><div className="mb-5 flex items-start justify-between"><div><h2 className="font-display text-sm font-semibold">الأداء الشهري</h2><p className="mt-1 text-xs text-muted">الإيرادات الفعلية والمستهدف · {period}</p></div><TrendingUp size={18} className="text-forest" /></div>
        <div className="h-[280px]" dir="ltr"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyRevenue} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}><CartesianGrid stroke="#EFEEE9" strokeDasharray="4 5" vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 10, fill: '#85877F' }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 10, fill: '#85877F' }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #EAE8E0', fontSize: 12 }} formatter={(value) => [`${value} ر.س`, 'الإيرادات']} /><Bar dataKey="actual" name="الفعلي" fill="#243D35" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div>
      </article>
      <article className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-6"><h2 className="font-display text-sm font-semibold">أكثر أنواع الغرف طلباً</h2><p className="mt-1 text-xs text-muted">توزيع الغرف المسجلة حسب الفئة</p>
        {roomTypes.length ? <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_1fr]"><div className="h-[250px]" dir="ltr"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={roomTypes} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={4} stroke="none">{roomTypes.map((row, index) => <Cell key={row.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip contentStyle={{ direction: 'rtl', borderRadius: 12, border: '1px solid #EAE8E0', fontSize: 12 }} /></PieChart></ResponsiveContainer></div><div className="space-y-4">{roomTypes.map((row, index) => <div key={row.name} className="flex items-center justify-between gap-2 text-xs"><span className="flex items-center gap-2 text-muted"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />{row.name}</span><strong>{row.value} غرفة</strong></div>)}</div></div> : <p className="py-16 text-center text-sm text-muted">لا توجد بيانات كافية لعرض التقرير.</p>}
      </article>
      <article className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-6 lg:col-span-2"><h2 className="font-display text-sm font-semibold">ملخص حالة الحجوزات</h2><p className="mt-1 text-xs text-muted">التوزيع الحالي للحجوزات حسب الحالة</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{['مؤكد', 'قادم', 'مقيم حالياً', 'مكتمل', 'ملغي'].map((status) => { const count = collections.reservations.filter((item) => item.status === status).length; return <div key={status} className="rounded-xl bg-[#F8F7F3] p-4"><span className="text-xs text-muted">{status}</span><p className="mt-2 font-display text-xl font-semibold">{count}</p><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E8E6DF]"><div className="h-full rounded-full bg-forest" style={{ width: `${collections.reservations.length ? count / collections.reservations.length * 100 : 0}%` }} /></div></div> })}</div>
      </article>
    </section>
  </div>
}
