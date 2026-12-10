import { X } from 'lucide-react'

export default function Modal({ title, children, onClose, wide = false }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#16231F]/55 p-3 backdrop-blur-[2px]" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#ECEAE3] bg-white px-5 py-4 sm:px-7">
          <h2 className="font-display text-base font-semibold text-charcoal">{title}</h2>
          <button className="icon-button" aria-label="إغلاق" onClick={onClose}><X size={18} /></button>
        </header>
        <div className="p-5 sm:p-7">{children}</div>
      </section>
    </div>
  )
}
