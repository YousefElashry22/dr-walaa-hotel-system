export default function StatusBadge({ children }) {
  const value = String(children || '')
  const tone = /مشغول|مقيم|مكتمل|مدفوع|متاح|مؤكد/.test(value) ? 'green'
    : /ملغي|مسترد|صيانة/.test(value) ? 'red'
      : /معلق|قادم|انتظار|مميز|VIP|تنظيف/.test(value) ? 'gold' : 'neutral'
  return <span className={`status-badge status-${tone}`}><span className="status-dot" />{value || '—'}</span>
}
