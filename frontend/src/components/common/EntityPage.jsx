import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal, ChevronRight, ChevronLeft, BedDouble, Users, Wifi, Coffee, Waves, Sparkles, Trash2, AlertTriangle, CalendarPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useSearchParams } from 'react-router-dom'
import { useHotelData } from '../../context/DataContext'
import { useAuth } from '../../context/AuthContext'
import PageHeader from './PageHeader'
import Modal from './Modal'
import EntityForm from './EntityForm'
import DataTable from './DataTable'
import StatusBadge from './StatusBadge'
import { pageConfig } from '../../data/pageConfig'

const pageSize = 6
const managerManagedCollections = new Set(['rooms', 'roomTypes', 'services'])
const formatCurrency = (value) => `${new Intl.NumberFormat('ar-SA').format(Number(value) || 0)} ر.س`
const recordId = (collection, record) => collection === 'guests' ? record.guestId ?? record.id : record.id

function RecordDetails({ record, config, history = [] }) {
  return <>
    <div className="grid gap-3 sm:grid-cols-2">
      {config.fields.map(([key, label]) => <div key={key} className="rounded-xl bg-[#F8F7F3] p-4">
        <p className="text-xs text-muted">{label}</p><p className="mt-1 break-words text-sm font-medium text-charcoal">{key === 'amount' || key === 'price' || key === 'salary' || key === 'nightlyRate' ? formatCurrency(record[key]) : record[key] || '—'}</p>
      </div>)}
    </div>
    {history.length > 0 && <section className="mt-6">
      <h3 className="mb-3 text-sm font-semibold">سجل الحجوزات السابقة</h3>
      <div className="overflow-x-auto rounded-xl border border-[#EAE8E0]"><table className="w-full min-w-[400px] text-right text-xs">
        <thead className="bg-[#F8F7F3] text-muted"><tr><th className="px-4 py-3">رقم الحجز</th><th className="px-4 py-3">الغرفة</th><th className="px-4 py-3">الوصول</th><th className="px-4 py-3">الحالة</th></tr></thead>
        <tbody>{history.map((item) => <tr key={item.id} className="border-t border-[#EEECE5]"><td className="px-4 py-3 font-medium text-forest">{item.id}</td><td className="px-4 py-3">{item.room}</td><td className="px-4 py-3">{item.checkIn}</td><td className="px-4 py-3">{item.status}</td></tr>)}</tbody>
      </table></div>
    </section>}
  </>
}

function ImageCards({ rows, onEdit, onDelete, onView, onBook, config, canManage }) {
  const isRoom = config.view === 'rooms'
  return <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
    {rows.map((row) => <article key={row.id} className="overflow-hidden rounded-2xl border border-[#E8E5DC] bg-white shadow-card">
      <div className="relative h-48 bg-cream">
        <img src={row.image || 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=85'} alt={row.type || row.name} className="h-full w-full object-cover" />
        {row.status && <div className="absolute right-4 top-4"><StatusBadge>{row.status}</StatusBadge></div>}
        {row.category && <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-forest">{row.category}</span>}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-medium text-[#9A7741]">{isRoom ? `غرفة ${row.number}` : row.capacity ? `${row.capacity} أشخاص` : 'تجربة ضيافة'}</p>
            <h3 className="mt-1 font-display text-base font-semibold text-charcoal">{isRoom ? row.type : row.name}</h3></div>
          <span className="whitespace-nowrap text-sm font-semibold text-forest">{formatCurrency(row.price)}<span className="font-normal text-muted">{isRoom ? ' / ليلة' : ''}</span></span>
        </div>
        <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-6 text-muted">{row.facilities || row.description || 'تفاصيل الإقامة والخدمات الفندقية.'}</p>
        {row.guestName && <p className="mt-2 text-xs font-medium text-forest">{row.status === 'مشغولة' ? 'النزيل الحالي' : 'نزيل الحجز'}: {row.guestName}</p>}
        {row.facilities && <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
          {(isRoom ? [BedDouble, Wifi, Coffee] : [Sparkles, Users, Waves]).map((Icon, index) => <span key={index} className="inline-flex items-center gap-1 rounded-full bg-[#F6F5F0] px-2.5 py-1"><Icon size={13} />{index === 0 ? (isRoom ? 'إقامة فاخرة' : 'ضيافة راقية') : index === 1 ? 'خدمة مميزة' : 'راحة متكاملة'}</span>)}
        </div>}
        <div className="mt-5 flex items-center justify-between border-t border-[#EEECE5] pt-4">
          <div className="flex items-center gap-3">
            <button className="text-sm font-semibold text-forest hover:text-[#47685C]" onClick={() => onView(row)}>عرض التفاصيل</button>
            {isRoom && row.status === 'متاحة' && <button type="button" className="button-primary !h-10 !px-3 !text-xs" onClick={() => onBook?.(row)}><CalendarPlus size={15} />احجز الآن</button>}
          </div>
          {canManage && <div className="flex gap-1"><button className="icon-button" title="تعديل" onClick={() => onEdit(row)}><SlidersHorizontal size={15} /></button><button className="icon-button text-[#A34F49]" title="حذف" onClick={() => onDelete(row)}><Trash2 size={15} /></button></div>}
        </div>
      </div>
    </article>)}
  </div>
}

export default function EntityPage({ collection, config }) {
  const { collections, loading, error, addRecord, updateRecord, deleteRecord } = useHotelData()
  const { isManager } = useAuth()
  const canManage = isManager || !managerManagedCollections.has(collection)
  const canDelete = collection !== 'guests' || isManager
  const [params] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') || '')
  const [statusFilter, setStatusFilter] = useState('')
  const [sort, setSort] = useState({ key: '', direction: 'asc' })
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const records = collections[collection] || []

  const filtered = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('ar')
    return records.filter((record) =>
      (!needle || config.search.some((key) => String(record[key] || '').toLocaleLowerCase('ar').includes(needle))) &&
      (!statusFilter || record.status === statusFilter),
    ).sort((a, b) => {
      if (!sort.key) return 0
      const left = a[sort.key] || ''
      const right = b[sort.key] || ''
      return String(left).localeCompare(String(right), 'ar', { numeric: true }) * (sort.direction === 'asc' ? 1 : -1)
    })
  }, [records, search, statusFilter, sort, config.search])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentRows = filtered.slice((page - 1) * pageSize, page * pageSize)
  const openNew = () => setModal({ mode: 'create' })
  const bookRoom = (room) => setModal({ mode: 'book', record: { room: room.number, nightlyRate: room.price } })
  const save = async (values) => {
    try {
      if (modal.mode === 'edit') {
        await updateRecord(collection, recordId(collection, modal.record), values)
        toast.success(`تم تحديث ${config.singular} بنجاح`)
      } else if (modal.mode === 'book') {
        await addRecord('reservations', { ...values, room: modal.record.room, nightlyRate: modal.record.nightlyRate })
        toast.success(`تم حجز الغرفة ${modal.record.room} بنجاح`)
      } else {
        await addRecord(collection, values)
        toast.success(`تمت إضافة ${config.singular} بنجاح`)
      }
      setModal(null)
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || `تعذر حفظ ${config.singular}`)
    }
  }
  const remove = (record) => setModal({ mode: 'delete', record })
  const confirmDelete = async () => {
    if (!modal || modal.mode !== 'delete') return
    setDeleting(true)
    try {
      await deleteRecord(collection, recordId(collection, modal.record))
      toast.success(`تم حذف ${config.singular}`)
      setModal(null)
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || `تعذر حذف ${config.singular}`)
    } finally {
      setDeleting(false)
    }
  }
  const onSort = (key) => setSort((old) => ({ key, direction: old.key === key && old.direction === 'asc' ? 'desc' : 'asc' }))
  const statusOptions = [...new Set(records.map((record) => record.status).filter(Boolean))]

  if (loading) return <div><PageHeader title={config.title} description={config.description} /><p className="rounded-2xl border border-[#EAE8E0] bg-white p-12 text-center text-sm text-muted">جاري تحميل البيانات...</p></div>
  if (error) return <div><PageHeader title={config.title} description={config.description} /><p className="rounded-2xl border border-red-200 bg-red-50 p-12 text-center text-sm text-red-700">{error}</p></div>

  return <div>
    <PageHeader title={config.title} description={config.description} actionLabel={canManage ? `إضافة ${config.singular} جديد` : undefined} onAction={canManage ? openNew : undefined} />
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#EAE8E0] bg-white p-3 shadow-card">
      <div className="relative min-w-[220px] flex-1">
        <Search size={17} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
        <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder={`ابحث في ${config.title}...`} className="form-input !border-0 !bg-[#F8F7F3] pr-10" aria-label={`البحث في ${config.title}`} />
      </div>
      {statusOptions.length > 0 && <select className="form-input w-auto min-w-36 !bg-[#F8F7F3]" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} aria-label="تصفية حسب الحالة">
        <option value="">كل الحالات</option>{statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
      </select>}
      <span className="px-2 text-xs text-muted">{filtered.length} نتيجة</span>
    </div>

    <div className="overflow-hidden rounded-2xl border border-[#EAE8E0] bg-white shadow-card">
      {config.view ? <div className="p-4 sm:p-6">
        {currentRows.length ? <ImageCards rows={currentRows} config={config} canManage={canManage} onView={(record) => setModal({ mode: 'view', record })} onEdit={(record) => setModal({ mode: 'edit', record })} onDelete={remove} onBook={bookRoom} />
          : <p className="p-12 text-center text-sm text-muted">لا توجد نتائج مطابقة.</p>}
      </div> : <DataTable rows={currentRows} columns={config.columns} sort={sort} onSort={onSort} onEdit={(record) => setModal({ mode: 'edit', record })} onView={(record) => setModal({ mode: 'view', record })} onDelete={canDelete ? remove : undefined} />}
      <div className="flex items-center justify-between border-t border-[#EEECE5] px-5 py-4">
        <span className="text-xs text-muted">عرض {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} من {filtered.length}</span>
        <div className="flex items-center gap-2">
          <button className="icon-button" aria-label="الصفحة السابقة" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronRight size={17} /></button>
          <span className="min-w-16 text-center text-xs text-muted">صفحة {page} / {pageCount}</span>
          <button className="icon-button" aria-label="الصفحة التالية" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}><ChevronLeft size={17} /></button>
        </div>
      </div>
    </div>
    {modal && <Modal
      wide={modal.mode === 'view'}
      title={modal.mode === 'book' ? `حجز الغرفة ${modal.record.room}` : modal.mode === 'create' ? `إضافة ${config.singular} جديد` : modal.mode === 'edit' ? `تعديل بيانات ${config.singular}` : modal.mode === 'delete' ? 'تأكيد الحذف' : `تفاصيل ${config.singular}`}
      onClose={() => setModal(null)}
    >
      {modal.mode === 'view' ? <RecordDetails record={modal.record} config={config} history={collection === 'guests' ? collections.reservations.filter((reservation) => reservation.guest === modal.record.name) : []} />
        : modal.mode === 'delete' ? <div>
          <div className="flex items-start gap-4 rounded-2xl border border-[#E8D8B8] bg-[#FAF7F0] p-4 sm:p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F0E7D5] text-[#92713D]"><AlertTriangle size={21} /></span>
            <div>
              <h3 className="text-sm font-semibold text-charcoal">هل تريد حذف {config.singular}؟</h3>
              <p className="mt-1 text-sm leading-6 text-muted">سيتم حذف «{modal.record.guest || modal.record.name || modal.record.number || modal.record.id}». لا يمكن التراجع عن هذا الإجراء.</p>
            </div>
          </div>
          <div className="mt-6 flex justify-start gap-3 border-t border-[#ECEAE3] pt-5">
            <button type="button" className="button-secondary" onClick={() => setModal(null)} disabled={deleting}>إلغاء</button>
            <button type="button" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#A34F49] px-5 text-sm font-medium text-white transition hover:bg-[#8F423D] disabled:cursor-not-allowed disabled:opacity-60" onClick={confirmDelete} disabled={deleting}>
              <Trash2 size={16} />{deleting ? 'جارٍ الحذف...' : 'تأكيد الحذف'}
            </button>
          </div>
        </div>         : <EntityForm
          config={modal.mode === 'book' ? pageConfig.reservations : config}
          record={modal.record}
          guestRecords={modal.mode === 'book' || collection === 'reservations' ? collections.guests : []}
          roomRecords={modal.mode === 'book' || collection === 'reservations' ? collections.rooms : []}
          roomTypeRecords={collection === 'rooms' ? collections.roomTypes : []}
          lockRoom={modal.mode === 'book'}
          submitLabel={modal.mode === 'book' ? 'تأكيد الحجز' : 'حفظ البيانات'}
          onSubmit={save}
          onCancel={() => setModal(null)}
        />}
    </Modal>}
  </div>
}
