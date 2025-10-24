import * as React from 'react'
import { useEffect, useRef } from 'react'

type MsgHandler = (m: any) => void

interface Props {
  html: string
  onMessage?: MsgHandler
  iframeId?: string
}

const StageIframe: React.FC<Props> = ({ html, onMessage, iframeId }) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null)

  // Build srcdoc with script that wires selection, dragging, and messaging
  const buildSrcDoc = (content: string) => {
    const escaped = content.replace(/<\/script>/g, '<\\/script>')
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <style>
    html,body{margin:0;padding:0;height:100%;background:transparent}
    body{display:flex;align-items:center;justify-content:center}
    .stage-root{width:720px;height:720px;position:relative;overflow:hidden;background:transparent}
    .__selected{outline:3px solid #3b82f6}
  </style>
</head>
<body>
  <div class="stage-root">${escaped}</div>
  <script>
    (function(){
      const uid = () => 'e-'+Math.random().toString(36).slice(2,9)
      const root = document.querySelector('.stage-root')
      // assign ids
      const assignIds = () => {
        Array.from(root.querySelectorAll('*')).forEach(el=>{
          if(!el.dataset.editableId) el.dataset.editableId = uid()
        })
      }
      assignIds()

      let selected = null
      const post = (type, data) => parent.postMessage({type, data}, '*')

      const clearSelection = () => {
        if(selected){ selected.classList.remove('__selected'); selected=null; post('selection-cleared', {}) }
      }

      root.addEventListener('click', (e)=>{
        e.preventDefault(); e.stopPropagation()
        const el = e.target
        if(selected) selected.classList.remove('__selected')
        selected = el
        selected.classList.add('__selected')
        const rect = selected.getBoundingClientRect()
        const rootRect = root.getBoundingClientRect()
        post('element-selected', {
          id: selected.dataset.editableId,
          tag: selected.tagName.toLowerCase(),
          rect: {top: rect.top - rootRect.top, left: rect.left - rootRect.left, width:rect.width, height:rect.height},
          attributes: Array.from(selected.attributes||[]).map(a=>({name:a.name,value:a.value})),
          text: selected.innerText
        })
      }, true)

      // dragging
      let dragState = null
      root.addEventListener('pointerdown', (e)=>{
        const el = e.target
        if(!el || el === root) return
        e.preventDefault()
        const id = el.dataset.editableId
        dragState = {el, startX: e.clientX, startY: e.clientY}
        const style = getComputedStyle(el)
        if(style.position === 'static') el.style.position = 'absolute'
        dragState.origLeft = parseFloat(el.style.left||el.getBoundingClientRect().left - root.getBoundingClientRect().left)
        dragState.origTop = parseFloat(el.style.top||el.getBoundingClientRect().top - root.getBoundingClientRect().top)
        el.setPointerCapture(e.pointerId)
      })

      root.addEventListener('pointermove', (e)=>{
        if(!dragState) return
        e.preventDefault()
        const dx = e.clientX - dragState.startX
        const dy = e.clientY - dragState.startY
        const nx = (dragState.origLeft||0) + dx
        const ny = (dragState.origTop||0) + dy
        dragState.el.style.left = nx + 'px'
        dragState.el.style.top = ny + 'px'
      })

      root.addEventListener('pointerup', (e)=>{
        if(!dragState) return
        const el = dragState.el
        const id = el.dataset.editableId
        post('element-updated', {id, attrs: {style: el.getAttribute('style'), innerText: el.innerText}})
        el.releasePointerCapture(e.pointerId)
        dragState = null
      })

      // double click to edit
      root.addEventListener('dblclick', (e)=>{
        const el = e.target
        if(!el) return
        el.contentEditable = true
        el.focus()
        const onBlur = ()=>{ post('element-updated',{id:el.dataset.editableId, attrs:{innerText:el.innerText}}); el.contentEditable=false; el.removeEventListener('blur', onBlur) }
        el.addEventListener('blur', onBlur)
      })

      // listen for parent messages
      window.addEventListener('message', (ev)=>{
        const msg = ev.data||{}
        if(msg.type === 'update-attrs'){
          const el = root.querySelector('[data-editable-id="'+msg.data.id+'"]')
          if(!el) return
          Object.keys(msg.data.attrs||{}).forEach(k=>{
            if(k==='innerText') el.innerText = msg.data.attrs[k]
            else el.setAttribute(k, msg.data.attrs[k])
          })
        }
        if(msg.type === 'set-html'){
          root.innerHTML = msg.data
          assignIds()
          post('ready', {})
        }
        if(msg.type === 'delete'){
          const el = root.querySelector('[data-editable-id="'+msg.data.id+'"]')
          if(el) el.remove()
        }
        if(msg.type === 'add'){
          const wrapper = document.createElement('div')
          wrapper.innerHTML = msg.data
          const node = wrapper.firstElementChild
          if(node){ if(!node.dataset.editableId) node.dataset.editableId = uid(); root.appendChild(node); post('element-added',{id: node.dataset.editableId, tag: node.tagName.toLowerCase()}) }
        }
      })

      // initial ready
      post('ready', {})
    })()
  <\/script>
</body>
</html>`
  }

  useEffect(() => {
    const handleWindowMessage = (ev: MessageEvent) => {
      const data = ev.data || {}
      // forward iframe messages to the optional prop handler
      if (onMessage) onMessage(data)
    }
    window.addEventListener('message', handleWindowMessage)
    return () => window.removeEventListener('message', handleWindowMessage)
  }, [onMessage])

  return (
    <iframe
      id={iframeId}
      ref={iframeRef}
      title="stage"
      sandbox="allow-scripts allow-same-origin"
      style={{ width: '100%', height: '100%', border: '1px solid #e5e7eb', borderRadius: 6 }}
      srcDoc={buildSrcDoc(html)}
    />
  )
}

export default StageIframe
