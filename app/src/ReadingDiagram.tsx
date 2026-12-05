import { Fragment, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import type { Reading } from './atlas-readings.ts'
import type { Visual } from './model.ts'
import { Diagram } from './visuals.tsx'

export function ReadingDiagram({diagram, visual}: {diagram:Reading['diagram'];visual:Visual}) {
  const [step,setStep]=useState(0)
  const active=diagram.parts[step]
  const illustrated=['ice','volcano','scroll'].includes(visual)
  return <figure className="reading-figure" aria-labelledby="mechanism-title">
    <figcaption>
      <h2 id="mechanism-title" tabIndex={-1}>{diagram.title}</h2>
      <p>図の各部分を選ぶと、下に説明が出ます。</p>
    </figcaption>
    <ol className={'diagram-path '+(diagram.layout||'sequence')} aria-label={diagram.layout==='compare'?'比較する二つの対象と比べ方':diagram.layout==='branch'?'出発点と二つの場合':'仕組みの流れ'}>
      {diagram.parts.map(({icon:Icon,label},i)=><Fragment key={label}>
        <li className={'diagram-part part-'+i}>
          <button type="button" aria-pressed={step===i} onClick={()=>setStep(i)}>
            <Icon aria-hidden="true" strokeWidth={1.6}/><span>{label}</span>
          </button>
        </li>
        {diagram.links[i]&&<li className={'diagram-link link-'+i}>
          <span>{diagram.links[i]}</span><ArrowRight aria-hidden="true"/>
        </li>}
      </Fragment>)}
    </ol>
    {diagram.layout==='loop'&&<div className="diagram-return"><RotateCcw size={17} aria-hidden="true"/> 選んだ条件で、もう一度試料を作る</div>}
    <div className="diagram-caption">
      <div className="diagram-explanation" aria-live="polite"><strong>{active.caption}</strong><p>{active.description}</p></div>
      <div className="diagram-paging" role="group" aria-label="図の説明を切り替える">
        <button type="button" aria-label="前の図の説明" onClick={()=>setStep(step-1)} disabled={step===0}><ArrowLeft size={18}/></button>
        <span aria-hidden="true">{step+1} / {diagram.parts.length}</span>
        <button type="button" aria-label="次の図の説明" onClick={()=>setStep(step+1)} disabled={step===diagram.parts.length-1}><ArrowRight size={18}/></button>
      </div>
    </div>
    {illustrated&&<div className="reading-art">
      <Diagram visual={visual} step={step} annotated/>
      <small>模式図・縮尺なし</small>
    </div>}
  </figure>
}
