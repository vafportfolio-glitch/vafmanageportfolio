'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'

interface SelectionContextValue {
  active: boolean
  setActive: (v: boolean) => void
  selectedFolders: Map<string, string>
  selectedFiles: Map<string, string>
  toggleFolder: (id: string, name: string) => void
  toggleFile: (id: string, name: string) => void
  removeFolder: (id: string) => void
  removeFile: (id: string) => void
  isFolderSelected: (id: string) => boolean
  isFileSelected: (id: string) => boolean
  clear: () => void
  totalCount: number
}

const SelectionContext = createContext<SelectionContextValue | null>(null)

export function SelectionProvider({ children }: { children: React.ReactNode }) {
  const [active, setActiveState] = useState(false)
  const [selectedFolders, setSelectedFolders] = useState<Map<string, string>>(new Map())
  const [selectedFiles, setSelectedFiles] = useState<Map<string, string>>(new Map())

  const setActive = useCallback((v: boolean) => {
    setActiveState(v)
    if (!v) {
      setSelectedFolders(new Map())
      setSelectedFiles(new Map())
    }
  }, [])

  const toggleFolder = useCallback((id: string, name: string) => {
    setSelectedFolders(prev => {
      const next = new Map(prev)
      if (next.has(id)) next.delete(id)
      else next.set(id, name)
      return next
    })
  }, [])

  const toggleFile = useCallback((id: string, name: string) => {
    setSelectedFiles(prev => {
      const next = new Map(prev)
      if (next.has(id)) next.delete(id)
      else next.set(id, name)
      return next
    })
  }, [])

  const removeFolder = useCallback((id: string) => {
    setSelectedFolders(prev => {
      const next = new Map(prev)
      next.delete(id)
      return next
    })
  }, [])

  const removeFile = useCallback((id: string) => {
    setSelectedFiles(prev => {
      const next = new Map(prev)
      next.delete(id)
      return next
    })
  }, [])

  const clear = useCallback(() => {
    setSelectedFolders(new Map())
    setSelectedFiles(new Map())
  }, [])

  const isFolderSelected = useCallback((id: string) => selectedFolders.has(id), [selectedFolders])
  const isFileSelected = useCallback((id: string) => selectedFiles.has(id), [selectedFiles])

  const value = useMemo(() => ({
    active,
    setActive,
    selectedFolders,
    selectedFiles,
    toggleFolder,
    toggleFile,
    removeFolder,
    removeFile,
    isFolderSelected,
    isFileSelected,
    clear,
    totalCount: selectedFolders.size + selectedFiles.size,
  }), [active, setActive, selectedFolders, selectedFiles, toggleFolder, toggleFile, removeFolder, removeFile, isFolderSelected, isFileSelected, clear])

  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>
}

export function useSelection() {
  const ctx = useContext(SelectionContext)
  if (!ctx) throw new Error('useSelection must be used within SelectionProvider')
  return ctx
}
