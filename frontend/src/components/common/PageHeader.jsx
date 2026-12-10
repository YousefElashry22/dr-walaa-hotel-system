import { Plus } from 'lucide-react'

export default function PageHeader({ title, description, actionLabel, onAction, eyebrow }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 text-xs font-semibold tracking-wide text-[#9A7741]">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-semibold text-charcoal sm:text-[28px]">{title}</h1>
        <p className="mt-2 text-sm text-muted">{description}</p>
      </div>
      {actionLabel && <button className="button-primary" onClick={onAction}><Plus size={17} />{actionLabel}</button>}
    </div>
  )
}
