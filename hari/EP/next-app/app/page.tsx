"use client"
import * as React from 'react'
import { useCallback, useMemo, useRef, useState } from 'react'
import Toolbar from '../components/Toolbar'
import StageIframe from '../components/StageIframe'
import PropertiesPanel from '../components/PropertiesPanel'
// DOMPurify is used at runtime inside the client bundle
const DOMPurify = typeof window !== 'undefined' ? require('dompurify') : { sanitize: (s:string)=>s }

export default function Page() {
  const [html, setHtml] = useState<string>('<div class="poster" style="width:720px;height:720px;position:relative;background:#f3f4f6;"></div>')
  const [selected, setSelected] = useState<any | null>(null)
  const iframeRef = useRef<any>(null)
  const historyRef = React.useRef<string[]>([])
  const [historyIndex, setHistoryIndex] = useState<number>(-1)
  const [isOverlay, setIsOverlay] = useState<boolean>(false)
  const [panelVisible, setPanelVisible] = useState<boolean>(true)

  const handleImport = useCallback((raw: string) => {
    const sanitized = DOMPurify.sanitize(raw, {ADD_TAGS:['style']})
    // extract body content if full html
    const m = sanitized.match(/<body[^>]*>([\s\S]*)<\/body>/i)
    const content = m ? m[1] : sanitized
    setHtml(content)
    // push to history
    setTimeout(()=>{
      const snapshot = content
      historyRef.current = historyRef.current.slice(0, historyIndex+1)
      historyRef.current.push(snapshot)
      setHistoryIndex(historyRef.current.length-1)
    }, 0)
  }, [])

  const onMessage = useCallback((m: any) => {
    if(!m) return
    if(m.type === 'ready') return
    if(m.type === 'element-selected'){
      const data = m.data
      setSelected({ id: data.id, tag: data.tag, rect: data.rect, attrs: data.attributes?.reduce((acc:any,a:any)=>{acc[a.name]=a.value;return acc},{}) , text: data.text })
    }
    // push snapshots on structural changes
    if(m.type === 'element-added' || m.type === 'element-updated' || m.type === 'selection-cleared'){
      // snapshot iframe content
      const ifr = document.querySelector('iframe') as HTMLIFrameElement
      const snapshot = (ifr && ifr.contentDocument?.querySelector('.stage-root')?.innerHTML) || html
      historyRef.current = historyRef.current.slice(0, historyIndex+1)
      historyRef.current.push(snapshot)
      setHistoryIndex(historyRef.current.length-1)
    }
  }, [])

  const postToIframe = useCallback((msg: any) => {
    // prefer overlay iframe if open
    const ifr = isOverlay ? document.querySelector('#overlay-frame') as HTMLIFrameElement : document.querySelector('iframe') as HTMLIFrameElement
    if(ifr && ifr.contentWindow) ifr.contentWindow.postMessage(msg, '*')
  }, [isOverlay])

  const getIframeSnapshot = useCallback(()=>{
    const ifr = document.querySelector('iframe') as HTMLIFrameElement
    return (ifr && ifr.contentDocument?.querySelector('.stage-root')?.innerHTML) || html
  }, [html])

  const pushHistorySnapshot = useCallback(()=>{
    const snapshot = getIframeSnapshot()
    historyRef.current = historyRef.current.slice(0, historyIndex+1)
    historyRef.current.push(snapshot)
    setHistoryIndex(historyRef.current.length-1)
  }, [getIframeSnapshot, historyIndex])

  const handleUpdate = useCallback((id: string, attrs: Record<string,string>) => {
    postToIframe({ type: 'update-attrs', data: { id, attrs } })
  }, [postToIframe])

  const handleFileReplace = useCallback((id: string, file: File) => {
    const reader = new FileReader()
    reader.onload = ()=>{
      const data = reader.result as string
      postToIframe({ type: 'update-attrs', data: { id, attrs: { src: data } } })
      // push history after a short delay to allow iframe to apply
      setTimeout(()=> pushHistorySnapshot(), 200)
    }
    reader.readAsDataURL(file)
  }, [postToIframe, pushHistorySnapshot])

  // close overlay on ESC
  React.useEffect(()=>{
    const onKey = (e: KeyboardEvent) => {
      if(e.key === 'Escape' && isOverlay) setIsOverlay(false)
    }
    window.addEventListener('keydown', onKey)
    return ()=> window.removeEventListener('keydown', onKey)
  }, [isOverlay])

  const handleAddText = () => {
    const html = '<div style="position:absolute;left:20px;top:20px;">New text</div>'
    postToIframe({ type: 'add', data: html })
  }

  const handleAddImage = () => {
    const html = '<img src="https://via.placeholder.com/200" style="position:absolute;left:40px;top:40px;width:200px;height:200px;" />'
    postToIframe({ type: 'add', data: html })
  }

  const handleDelete = () => {
    if(!selected) return
    if(!confirm('Delete selected element?')) return
    postToIframe({ type: 'delete', data: { id: selected.id } })
    setSelected(null)
  }

  // Undo / Redo
  const undo = useCallback(()=>{
    if(historyIndex <= 0) return
    const newIndex = historyIndex - 1
    const snap = historyRef.current[newIndex]
    postToIframe({ type: 'set-html', data: snap })
    setHistoryIndex(newIndex)
    setSelected(null)
  }, [historyIndex, postToIframe])

  const redo = useCallback(()=>{
    if(historyIndex >= historyRef.current.length-1) return
    const newIndex = historyIndex + 1
    const snap = historyRef.current[newIndex]
    postToIframe({ type: 'set-html', data: snap })
    setHistoryIndex(newIndex)
    setSelected(null)
  }, [historyIndex, postToIframe])

  // keyboard handlers
  React.useEffect(()=>{
    const onKey = (e: KeyboardEvent)=>{
      if(e.key === 'Delete'){
        e.preventDefault(); handleDelete()
      }
      if((e.ctrlKey||e.metaKey) && e.key.toLowerCase() === 'z'){
        e.preventDefault(); undo()
      }
      if((e.ctrlKey||e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))){
        e.preventDefault(); redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  const handleExport = () => {
    // ask iframe for inner html by sending a message that we implemented earlier - but simpler: serialize current html state
    const ifr = document.querySelector('iframe') as HTMLIFrameElement
    let docHtml = '<!doctype html>\n<html><head><meta charset="utf-8" /><meta data-generated-by="editable-html-poster" /></head><body>'
    if(ifr && ifr.contentDocument){
      const inner = ifr.contentDocument.querySelector('.stage-root')?.innerHTML || html
      docHtml += inner + '</body></html>'
      const blob = new Blob([docHtml], { type: 'text/html' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'poster.html'
      a.click()
      URL.revokeObjectURL(url)
    } else {
      alert('Export failed')
    }
  }

  return (
    <div className="w-full flex flex-col gap-3">
  <Toolbar onImportHtml={handleImport} onAddText={handleAddText} onAddImage={handleAddImage} onExport={handleExport} onDelete={handleDelete} onUndo={undo} onRedo={redo} onToggleFull={()=>setIsOverlay(s=>!s)} onTogglePanel={()=>setPanelVisible(v=>!v)} />
      <div className={`flex gap-4 main-area`}>
        <div className="left-pane bg-white p-2 rounded">
          <div className="stage-frame-wrap">
            <StageIframe html={html} onMessage={onMessage} />
          </div>
        </div>
        <div className={`right-pane ${panelVisible ? '' : 'collapsed'}`}>
          <PropertiesPanel selected={selected} onUpdate={handleUpdate} onFileReplace={handleFileReplace} />
        </div>
      </div>
      <div className="status-bar">
        {selected ? `Selected: ${selected.tag} (${Math.round(selected.rect?.left||0)},${Math.round(selected.rect?.top||0)})` : 'No selection'}
      </div>
      {isOverlay && (
        <div className="overlay">
          <div className="overlay-backdrop" onClick={()=>setIsOverlay(false)} />
          <div className="overlay-content">
            <StageIframe html={html} onMessage={onMessage} iframeId="overlay-frame" />
            <div className="overlay-panel panel">
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <div style={{fontWeight:700}}>Properties</div>
                <div>
                  <button className="btn" onClick={()=>setIsOverlay(false)}>Close</button>
                </div>
              </div>
              <div style={{marginTop:10}}>
                <PropertiesPanel selected={selected} onUpdate={handleUpdate} onFileReplace={handleFileReplace} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
