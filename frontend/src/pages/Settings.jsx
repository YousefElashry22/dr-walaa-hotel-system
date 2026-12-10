import { useEffect, useState } from 'react'
import { BellRing, Building2, Check, Palette, UserRound } from 'lucide-react'
import toast from 'react-hot-toast'
import PageHeader from '../components/common/PageHeader'

const defaults = {
  hotelName: 'دار الضيافة', email: 'hello@daraldiyafa.sa', phone: '+966 11 456 7890',
  manager: 'فيصل العتيبي', managerEmail: 'faisal@daraldiyafa.sa', locale: 'ar-SA', theme: 'فاتح',
  reservationAlerts: true, paymentAlerts: true, dailySummary: false,
}
const SETTINGS_KEY = 'dar-al-diyafa-settings-v1'

function Toggle({ checked, onChange, label }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-forest' : 'bg-[#D6D7D1]'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'right-1' : 'right-6'}`} /></button>
}

export default function Settings() {
  const [settings, setSettings] = useState(() => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') } }
    catch (error) { console.error('تعذر استعادة الإعدادات:', error); return defaults }
  })
  useEffect(() => { document.documentElement.dataset.theme = settings.theme === 'داكن' ? 'dark' : 'light' }, [settings.theme])
  const update = (key, value) => setSettings((state) => ({ ...state, [key]: value }))
  const save = (event) => {
    event.preventDefault()
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    toast.success('تم حفظ إعدادات الفندق')
  }
  return <div>
    <PageHeader title="الإعدادات" description="خصص تجربة الإدارة وبيانات الفندق حسب احتياجك." />
    <form onSubmit={save} className="grid items-start gap-5 xl:grid-cols-[1fr_330px]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-7">
          <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-[#F3EFE6] p-2.5 text-[#967342]"><Building2 size={18} /></span><div><h2 className="text-sm font-semibold">معلومات الفندق</h2><p className="mt-1 text-[10px] text-muted">البيانات التي تظهر في ملفات الفندق</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2"><label className="form-label">اسم الفندق<input className="form-input" value={settings.hotelName} onChange={(event) => update('hotelName', event.target.value)} required /></label><label className="form-label">البريد الإلكتروني<input type="email" className="form-input" value={settings.email} onChange={(event) => update('email', event.target.value)} required /></label><label className="form-label">رقم الهاتف<input type="tel" className="form-input" value={settings.phone} onChange={(event) => update('phone', event.target.value)} required /></label><label className="form-label">العملة<select className="form-input" defaultValue="ر.س — ريال سعودي"><option>ر.س — ريال سعودي</option><option>د.إ — درهم إماراتي</option><option>د.ك — دينار كويتي</option></select></label></div>
        </section>
        <section className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-7">
          <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-[#EAF1E9] p-2.5 text-forest"><UserRound size={18} /></span><div><h2 className="text-sm font-semibold">الملف الشخصي</h2><p className="mt-1 text-[10px] text-muted">معلومات مدير الفندق</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2"><label className="form-label">الاسم الكامل<input className="form-input" value={settings.manager} onChange={(event) => update('manager', event.target.value)} required /></label><label className="form-label">البريد الإلكتروني<input type="email" className="form-input" value={settings.managerEmail} onChange={(event) => update('managerEmail', event.target.value)} required /></label></div>
        </section>
        <section className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card sm:p-7">
          <div className="mb-5 flex items-center gap-3"><span className="rounded-xl bg-[#F3EFE6] p-2.5 text-[#967342]"><BellRing size={18} /></span><div><h2 className="text-sm font-semibold">التنبيهات</h2><p className="mt-1 text-[10px] text-muted">اختر التنبيهات التي تهمك</p></div></div>
          <div className="divide-y divide-[#F0EEE8]">{[['reservationAlerts', 'تنبيهات الحجوزات', 'إشعار عند إنشاء حجز أو تعديله'], ['paymentAlerts', 'تنبيهات المدفوعات', 'إشعار بحالة الدفع والاسترداد'], ['dailySummary', 'ملخص يومي', 'استلام ملخص يومي لحركة الفندق']].map(([key, title, note]) => <div key={key} className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"><div><p className="text-xs font-medium">{title}</p><p className="mt-1 text-[10px] text-muted">{note}</p></div><Toggle label={title} checked={settings[key]} onChange={(value) => update(key, value)} /></div>)}</div>
        </section>
        <button type="submit" className="button-primary"><Check size={16} />حفظ التغييرات</button>
      </div>
      <aside className="space-y-5">
        <section className="rounded-2xl border border-[#EAE8E0] bg-white p-5 shadow-card"><div className="mb-4 flex items-center gap-3"><span className="rounded-xl bg-[#F3EFE6] p-2.5 text-[#967342]"><Palette size={18} /></span><div><h2 className="text-sm font-semibold">المظهر واللغة</h2><p className="mt-1 text-[10px] text-muted">تفضيلات العرض</p></div></div>
          <label className="form-label">المظهر<select className="form-input" value={settings.theme} onChange={(event) => update('theme', event.target.value)}><option>فاتح</option><option>داكن</option></select></label>
          <label className="form-label mt-4">اللغة والمنطقة<select className="form-input" value={settings.locale} onChange={(event) => update('locale', event.target.value)}><option value="ar-SA">العربية — السعودية</option><option value="ar-AE">العربية — الإمارات</option></select></label>
          <p className="mt-4 rounded-xl bg-[#F8F7F3] p-3 text-[10px] leading-5 text-muted">واجهة النظام باللغة العربية وبتنسيق من اليمين إلى اليسار.</p>
        </section>
        <section className="overflow-hidden rounded-2xl bg-forest p-5 text-white shadow-card"><div className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/50 text-gold"><span className="font-display text-lg">د</span></div><h3 className="mt-4 font-display text-sm font-semibold">دار الضيافة</h3><p className="mt-2 text-[10px] leading-5 text-[#C5D1C9]">مساحة واحدة تجمع تفاصيل الإقامة، فريق العمل، وتجربة ضيوفكم.</p><div className="mt-4 border-t border-white/10 pt-3 text-[9px] text-[#AFC1B5]">الإصدار 1.0 · تجربة تشغيل محلية</div></section>
      </aside>
    </form>
  </div>
}
