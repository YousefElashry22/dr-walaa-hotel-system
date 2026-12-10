import { ArrowDownUp, Eye, Pencil, Trash2 } from 'lucide-react'
import StatusBadge from './StatusBadge'

const dateFormatter = new Intl.DateTimeFormat('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })
const numberFormatter = new Intl.NumberFormat('ar-SA')

function display(value, type) {
  if (value === undefined || value === null || value === '') return '—'
  if (type === 'currency') return `${numberFormatter.format(Number(value))} ر.س`
  if (type === 'date') {
    const date = new Date(`${value}T12:00:00`)
    return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
  }
  return value
}

export default function DataTable({ rows, columns, onEdit, onDelete, onView, sort, onSort }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-right">
        <thead><tr className="border-b border-[#EAE8E0] bg-[#FAF9F6]">
          {columns.map(([key, label]) => <th key={key} className="px-5 py-4 text-xs font-semibold text-muted">
            <button className="inline-flex items-center gap-1.5 hover:text-forest" onClick={() => onSort(key)}>{label}<ArrowDownUp size={12} className={sort.key === key ? 'text-gold' : 'opacity-30'} /></button>
          </th>)}
          <th className="px-5 py-4 text-xs font-semibold text-muted">الإجراءات</th>
        </tr></thead>
        <tbody>
          {rows.map((row) => <tr key={row.id} className="border-b border-[#F0EEE8] last:border-0 transition-colors hover:bg-[#FCFBF8]">
            {columns.map(([key, , type]) => <td key={key} className="px-5 py-4 text-sm text-charcoal">
              {type === 'status' ? <StatusBadge>{row[key]}</StatusBadge>
                : key === 'id' || key === 'reservation' ? <span className="font-medium text-forest">{row[key] || '—'}</span>
                  : <span className={type === 'currency' ? 'whitespace-nowrap font-medium tabular-nums' : ''}>{display(row[key], type)}</span>}
            </td>)}
            <td className="px-5 py-3"><div className="flex items-center gap-1">
              {onView && <button className="icon-button" title="عرض التفاصيل" onClick={() => onView(row)}><Eye size={16} /></button>}
              {onEdit && <button className="icon-button" title="تعديل" onClick={() => onEdit(row)}><Pencil size={15} /></button>}
              {onDelete && <button className="icon-button text-[#A34F49] hover:bg-red-50" title="حذف" onClick={() => onDelete(row)}><Trash2 size={15} /></button>}
            </div></td>
          </tr>)}
          {rows.length === 0 && <tr><td colSpan={columns.length + 1} className="p-12 text-center text-sm text-muted">لا توجد نتائج مطابقة لبحثك.</td></tr>}
        </tbody>
      </table>
    </div>
  )
}
