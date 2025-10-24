import * as React from 'react'

interface Props {
  selected: any | null
  onUpdate: (id: string, attrs: Record<string,string>) => void
  onFileReplace?: (id: string, file: File) => void
}

function parseStyle(s?: string) {
  const out: Record<string,string> = {}
  if(!s) return out
  s.split(';').map(p=>p.trim()).filter(Boolean).forEach(pair=>{
    const [k,v] = pair.split(':').map(x=>x.trim())
    if(k && v) out[k]=v
  })
  return out
}

function styleToString(obj: Record<string,string>){
  return Object.keys(obj).map(k=>`${k}: ${obj[k]}`).join('; ')
}

const PropertiesPanel: React.FC<Props> = ({ selected, onUpdate, onFileReplace }) => {
  if(!selected) return <div className="panel properties-panel"><div className="prop-empty">No selection</div></div>
  const isImage = selected.tag === 'img'
  const currentStyle = parseStyle(selected.attrs?.style)
  return (
    <div className="panel properties-panel">
      <div className="prop-header">
        <div>
          <div className="prop-type">{selected.tag.toUpperCase()}</div>
          <div className="prop-id">id: {selected.id}</div>
        </div>
      </div>
      <div className="prop-body">
        <div className="prop-row">
          <div className="label">Position</div>
          <div className="control small">{Math.round(selected.rect?.left||0)}, {Math.round(selected.rect?.top||0)}</div>
        </div>

        {isImage ? (
          <>
            <div className="prop-row">
              <div className="label">Preview</div>
              <div className="control">
                <img src={selected.attrs?.src} alt={selected.attrs?.alt||''} className="image-preview" />
              </div>
            </div>

            <div className="prop-row">
              <div className="label">Source</div>
              <div className="control"><input className="input" defaultValue={selected.attrs?.src||''} onBlur={(e)=>onUpdate(selected.id,{src:(e.target as HTMLInputElement).value})} /></div>
            </div>

            <div className="prop-row">
              <div className="label">Replace</div>
              <div className="control">
                <input type="file" className="file-input" accept="image/*" onChange={(e)=>{ const f = e.target.files?.[0]; if(f && onFileReplace) onFileReplace(selected.id, f) }} />
              </div>
            </div>

            <div className="prop-row">
              <div className="label">Alt text</div>
              <div className="control"><input className="input" defaultValue={selected.attrs?.alt||''} onBlur={(e)=>onUpdate(selected.id,{alt:(e.target as HTMLInputElement).value})} /></div>
            </div>

            <div className="prop-row">
              <div className="label">Width</div>
              <div className="control small"><input className="input" defaultValue={selected.attrs?.width||''} onBlur={(e)=>onUpdate(selected.id,{width:(e.target as HTMLInputElement).value})} /></div>
            </div>
          </>
        ) : (
          <>
            <div className="prop-row">
              <div className="label">Text</div>
              <div className="control"><textarea className="textarea" defaultValue={selected.text||''} onBlur={(e)=>onUpdate(selected.id,{innerText:(e.target as HTMLTextAreaElement).value})} /></div>
            </div>

            <div className="prop-row">
              <div className="label">Font size (px)</div>
              <div className="control small"><input className="input" defaultValue={currentStyle['font-size']?.replace('px','')||''} onBlur={(e)=>{ const v = e.target.value; const st = {...currentStyle}; if(v) st['font-size'] = v+'px'; else delete st['font-size']; onUpdate(selected.id,{style: styleToString(st)}) }} /></div>
            </div>

            <div className="prop-row">
              <div className="label">Color</div>
              <div className="control small"><input type="color" className="color-input" defaultValue={currentStyle['color']||'#000000'} onChange={(e)=>{ const v=e.target.value; const st={...currentStyle}; st['color']=v; onUpdate(selected.id,{style: styleToString(st)}) }} /></div>
            </div>

            <div className="prop-row">
              <div className="label">Font weight</div>
              <div className="control small">
                <select className="select" defaultValue={currentStyle['font-weight']||'normal'} onChange={(e)=>{ const v=e.target.value; const st={...currentStyle}; st['font-weight']=v; onUpdate(selected.id,{style: styleToString(st)}) }}>
                  <option value="normal">Normal</option>
                  <option value="bold">Bold</option>
                  <option value="700">700</option>
                </select>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default PropertiesPanel
