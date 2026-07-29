'use client'

import { X, ListChecks } from 'lucide-react'
import { useSelection } from '@/lib/SelectionContext'

export function SelectionModeBanner() {
  const { active, setActive, totalCount } = useSelection()

  if (!active) return null

  return (
    <div className="sticky top-[57px] z-40 flex justify-end px-6 pt-3 pointer-events-none">
      <div
        className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 pointer-events-auto"
        style={{
          background: 'rgba(55,202,55,0.1)',
          border: '1px solid rgba(55,202,55,0.25)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
      >
        <ListChecks size={14} style={{ color: 'var(--brand-green-400)' }} />
        <span className="text-xs font-medium" style={{ color: 'var(--fg-primary)' }}>
          Selection mode is on{totalCount > 0 ? ` · ${totalCount} selected` : ''}
        </span>
        <button
          onClick={() => setActive(false)}
          className="flex items-center gap-1 h-6 rounded-md px-2 text-[11px] font-medium transition-all duration-150"
          style={{ background: 'rgba(255,255,255,0.08)', color: 'var(--fg-secondary)' }}
        >
          <X size={11} /> Close
        </button>
      </div>
    </div>
  )
}
