import React, { useRef, useCallback } from 'react'

interface Props {
  onImportHtml: (html: string) => void
  onAddText: () => void
  onAddImage: () => void
  onExport: () => void
  onDelete: () => void
  onUndo?: () => void
  onRedo?: () => void
  onToggleFull?: () => void
  onTogglePanel?: () => void
}

const Toolbar: React.FC<Props> = ({
  onImportHtml,
  onAddText,
  onAddImage,
  onExport,
  onDelete,
  onUndo,
  onRedo,
  onToggleFull,
  onTogglePanel,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null)

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return
      const text = await file.text()
      onImportHtml(text)
      // reset so same file can be re-selected if needed
      if (fileRef.current) fileRef.current.value = ''
    },
    [onImportHtml]
  )

  const handlePaste = useCallback(() => {
    const raw = window.prompt('Paste HTML content')
    if (raw) onImportHtml(raw)
  }, [onImportHtml])

  return (
    <div className="toolbar panel">
      <input
        ref={fileRef}
        type="file"
        accept=".html"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <button className="btn" onClick={() => fileRef.current?.click()}>
        Import HTML
      </button>
      <button className="btn" onClick={handlePaste}>
        Paste HTML
      </button>

      <button className="btn" onClick={onAddText}>
        Add Text
      </button>
      <button className="btn" onClick={onAddImage}>
        Add Image
      </button>
      <button className="btn danger" onClick={onDelete}>
        Delete
      </button>

      <div style={{ flex: 1 }} />

      <button className="btn" onClick={() => onTogglePanel?.()}>
        Toggle Panel
      </button>
      <button className="btn" onClick={() => onToggleFull?.()}>
        Toggle Fullscreen
      </button>
      <button className="btn" onClick={() => onUndo?.()}>
        Undo
      </button>
      <button className="btn" onClick={() => onRedo?.()}>
        Redo
      </button>
      <button className="btn primary" onClick={onExport}>
        Export
      </button>
    </div>
  )
}

export default Toolbar
