'use client'

import { useState } from 'react'
import { Download, X, Loader2, ChevronUp, ChevronDown, Folder, FileText } from 'lucide-react'
import { useSelection } from '@/lib/SelectionContext'
import { Toast } from '@/components/Toast'

export function BulkDownloadBar() {
  const { active, selectedFolders, selectedFiles, removeFolder, removeFile, clear, totalCount } = useSelection()
  const [downloading, setDownloading] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [toast, setToast] = useState({ visible: false, message: '' })

  if (!active) return null

  async function handleDownloadAll() {
    if (totalCount === 0) {
      setToast({ visible: true, message: 'Select at least one folder or file first.' })
      return
    }
    setDownloading(true)
    try {
      const res = await fetch('/api/download-zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folderIds: Array.from(selectedFolders.keys()),
          fileIds: Array.from(selectedFiles.keys()),
        }),
      })
      if (!res.ok) {
        const message = await res.text()
        setToast({ visible: true, message: message || 'Could not build the download.' })
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'download.zip'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      clear()
      setReviewOpen(false)
    } catch {
      setToast({ visible: true, message: 'Network error — please try again.' })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <>
      <div
        className="fixed bottom-0 left-0 right-0 z-[150]"
        style={{
          background: 'rgba(10, 13, 12, 0.92)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderTop: '1px solid var(--border-subtle)',
          boxShadow: '0 -8px 32px -8px rgba(0,0,0,0.5)',
        }}
      >
        {/* Review list — exactly what's queued, with per-item remove */}
        {reviewOpen && totalCount > 0 && (
          <div
            className="manage-access-scroll max-h-[240px] overflow-y-auto px-6 py-3 flex flex-col gap-1.5"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
          >
            {Array.from(selectedFolders.entries()).map(([id, name]) => (
              <div key={`f-${id}`} className="flex items-center justify-between gap-2 text-xs py-1">
                <span className="flex items-center gap-2 min-w-0" style={{ color: 'var(--fg-secondary)' }}>
                  <Folder size={13} style={{ color: 'var(--brand-green-400)' }} className="shrink-0" />
                  <span className="truncate">{name}</span>
                  <span className="shrink-0" style={{ color: 'var(--fg-muted)' }}>(entire folder)</span>
                </span>
                <button onClick={() => removeFolder(id)} className="shrink-0" style={{ color: 'var(--fg-muted)' }}>
                  <X size={13} />
                </button>
              </div>
            ))}
            {Array.from(selectedFiles.entries()).map(([id, name]) => (
              <div key={`file-${id}`} className="flex items-center justify-between gap-2 text-xs py-1">
                <span className="flex items-center gap-2 min-w-0" style={{ color: 'var(--fg-secondary)' }}>
                  <FileText size={13} style={{ color: 'var(--brand-blue-400)' }} className="shrink-0" />
                  <span className="truncate">{name}</span>
                </span>
                <button onClick={() => removeFile(id)} className="shrink-0" style={{ color: 'var(--fg-muted)' }}>
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <button
            onClick={() => setReviewOpen(v => !v)}
            disabled={totalCount === 0}
            className="flex items-center gap-1.5 text-sm disabled:opacity-50"
            style={{ color: 'var(--fg-secondary)' }}
          >
            {reviewOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            {totalCount === 0
              ? 'Check folders or files to include them.'
              : `${selectedFolders.size} ${selectedFolders.size === 1 ? 'folder' : 'folders'}, ${selectedFiles.size} ${selectedFiles.size === 1 ? 'file' : 'files'} selected`}
          </button>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={clear}
              disabled={totalCount === 0 || downloading}
              className="flex items-center gap-1.5 h-9 rounded-xl px-3.5 text-xs font-medium transition-all duration-150 disabled:opacity-40"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--fg-secondary)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              <X size={13} /> Clear
            </button>
            <button
              onClick={handleDownloadAll}
              disabled={totalCount === 0 || downloading}
              className="flex items-center gap-1.5 h-9 rounded-xl px-4 text-xs font-medium transition-all duration-150 disabled:opacity-40"
              style={{ background: 'var(--gradient-green)', color: 'var(--fg-on-brand)' }}
            >
              {downloading ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              {downloading ? 'Preparing ZIP...' : `Download all${totalCount ? ` (${totalCount})` : ''}`}
            </button>
          </div>
        </div>
      </div>

      <Toast
        message={toast.message}
        visible={toast.visible}
        onClose={() => setToast({ visible: false, message: '' })}
      />
    </>
  )
}
