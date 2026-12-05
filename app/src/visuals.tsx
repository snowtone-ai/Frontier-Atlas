import { useEffect, useId, useState } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'
import type { Scene, Visual, World } from './model.ts'

const ice: Scene[] = [
  { label: '氷の裂け目', change: '入口を決める', effect: '観測機を氷の下へ通せる位置を選ぶ。入口に届かなければ、計画した範囲は観測できない。' },
  { label: '氷と海の境界', change: '二つの面を比べる', effect: '氷に沿って航行すると、水平面と斜面や割れ目を別々に測れる。融解と再凍結は地点の条件に依存する。' },
  { label: '次の航路', change: '空白から再訪先を選ぶ', effect: '航跡の途切れた場所に観測値はない。機体の回収に失敗しても記録を残せるかは、次の観測計画の条件になる。' },
]
const volcano: Scene[] = [
  { label: '地表の変形', change: '外側から変化を探す', effect: '衛星レーダーで山の表面が変化した場所を比較する。表面の動きだけでは地下の原因を一つに絞れない。' },
  { label: '内部の密度', change: '山を通る方向を変える', effect: '山を通過したミュオンを観測し、通りにくさから経路上の密度を推定する。雨や侵食も解釈に関わり得る。' },
  { label: '観測を重ねる', change: '別々の計器で仮説を絞る', effect: '同じ場所と時期で照合すると、単独の計器とは異なる制約が得られる。桜島の原典は過去の活動の解釈を扱う。' },
]
const orbit: Scene[] = [
  { label: '軌道上の工程', change: '微小重力で成形する', effect: 'Hicari が扱った結晶育成と、NASA の光ファイバーの連続成形は異なる試験。軌道実験として別々に扱う。' },
  { label: '帰還と検査', change: '地上の対照試料と比べる', effect: '試料が戻ったら、同材・同じ方法で品質を検査する。成形できたことだけでは、地上品を上回るかは分からない。' },
  { label: '工程の条件', change: '量産に必要な条件を考える', effect: '材料を地上で増やす工程と、輸送・回収を含む費用を別に調べる。用途ごとの成立条件は未確定。' },
]
const scroll: Scene[] = [
  { label: '断層像', change: '内部を撮る', effect: '巻物を物理的に広げず、内部の層を撮影した断層を照合する。' },
  { label: '層の展開', change: '連続する表面を写す', effect: '断層から追跡できた面を平らな座標へ変換する。層がつぶれた場所では対応が途切れる。' },
  { label: '判読', change: '弱い信号を調べる', effect: '面の上の信号が文字かどうかを原画像と対照し、専門家が読みを照合する。' },
]
const labels: Record<Visual, string> = {
  ice:'氷棚の断面', volcano:'観測の重ね合わせ', orbit:'軌道と地上の工程', scroll:'巻物の展開', coast:'地形・観測の模式図',
  grid:'配電と設備', water:'水の流れ', flow:'仕組みと成立条件', region:'調査領域',
}
export const domainScenes: Partial<Record<Visual, Scene[]>> = { ice, volcano, orbit, scroll }

const plain = '#7aafbb'
const warm = '#fab784'
const highlight = '#c6ffff'

const callouts: Partial<Record<Visual, [x:number,y:number,label:string][]>> = {
  ice:[[171,55,'入口'],[311,167,'無人潜水機'],[530,194,'未測定の場所']],
  volcano:[[264,89,'衛星レーダー'],[481,207,'ミュオン検出器'],[321,165,'照合する範囲']],
  scroll:[[166,135,'撮影した断面'],[344,140,'たどった層'],[480,156,'文字の跡']],
}

export function Diagram({ visual, step = 0, compact = false, annotated = false, cover = false }: {
  visual: Visual; step?: number; compact?: boolean; annotated?: boolean; cover?: boolean
}) {
  const id = useId()
  const hot = (index: number) => compact || step === index ? highlight : plain
  const alpha = (index: number) => compact || step === index ? 1 : .36
  const callout=annotated?callouts[visual]?.[step]:undefined
  return <svg viewBox="0 0 600 290" className={'diagram diagram-' + visual} role={compact ? undefined : 'img'}
    aria-hidden={compact || undefined} aria-label={compact ? undefined : [labels[visual],callout?.[2]].filter(Boolean).join('・')}
    preserveAspectRatio={cover?'xMidYMid slice':'xMidYMid meet'}>
    <defs>
      <pattern id={id+'grid'} width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#7aafbb" strokeOpacity=".13"/></pattern>
      <linearGradient id={id+'sea'} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#214b63"/><stop offset="1" stopColor="#0d213d"/></linearGradient>
      <linearGradient id={id+'rock'} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#725448"/><stop offset="1" stopColor="#342835"/></linearGradient>
      <radialGradient id={id+'planet'}><stop stopColor="#2e687c"/><stop offset="1" stopColor="#102336"/></radialGradient>
    </defs>
    <rect width="600" height="290" fill="#101d2a"/>
    <rect width="600" height="290" fill={'url(#'+id+'grid)'}/>
    {visual === 'ice' && <>
      <path d="M42 130H560V256H42Z" fill={'url(#'+id+'sea)'}/>
      <path d="M42 58 167 53 235 62 348 45 450 45 559 58V108L499 113 464 130 432 103 390 112 348 137 322 110 286 136 240 130 198 145 166 115 140 128 42 123Z" fill="#376a85" stroke="#8ac3d6" strokeWidth="2"/>
      <path d="M42 86 188 88 235 94 348 77 450 78 559 83M42 104 171 103 227 111 371 94 525 97" fill="none" stroke="#87bbd0" opacity=".47"/>
      <path d="M42 237 110 219 165 226 230 214 309 237 448 218 560 237V254H42Z" fill="#354a58" stroke="#5a7483"/>
      <g className="plot-layer" opacity={alpha(0)} stroke={hot(0)}><path d="M171 47V162" strokeWidth="2" strokeDasharray="5 5"/><circle cx="171" cy="55" r="8" fill="#92dae3"/></g>
      <g className="plot-layer" opacity={alpha(1)} stroke={hot(1)} strokeWidth="2"><path d="M172 164C251 182 300 172 349 148S425 169 466 159" fill="none" strokeDasharray="7 6"/><path d="M293 173l14-11h24l12 8-12 9h-24Z" fill={warm} stroke={warm}/><path d="M338 173 363 153m-20 23 25-4" opacity=".6"/></g>
      <g className="plot-layer" opacity={alpha(2)} stroke={hot(2)}><path d="M449 160q88-28 83 29" fill="none" strokeWidth="2" strokeDasharray="3 7"/><circle cx="530" cy="194" r="15" fill="none" strokeWidth="2"/><path d="M521 194h18m-9-9v18"/></g>
      {!compact && <g className="plot-text"><text x="49" y="41">氷棚</text><text x="53" y="192">海水</text><text x="52" y="269">海底</text>{!annotated&&<text x="450" y="265">縮尺なし</text>}</g>}
    </>}
    {visual === 'volcano' && <>
      <path d="M42 231 105 211 148 183 187 162 218 133 267 95 292 89 323 61 346 66 362 91 398 110 450 163 552 226V254H42Z" fill={'url(#'+id+'rock)'} stroke="#c38c83" strokeWidth="2"/>
      <path d="M150 209 203 195 235 165 273 155 318 116 359 126 417 154 461 192 512 221" fill="none" stroke="#af7768" opacity=".6"/>
      <path d="M214 234 275 224 288 181 329 160 334 92m-11 73 29 31 6 37" fill="none" stroke={warm} strokeWidth="9" opacity=".55"/>
      <g className="plot-layer" opacity={alpha(0)} fill="none" stroke={hot(0)} strokeWidth="2"><path d="M156 65q81-69 166-24M179 79q58-44 120-24M196 94q41-34 79-21"/><path d="M227 76 267 105m22-65 37 31" strokeDasharray="4 5"/></g>
      <g className="plot-layer" opacity={alpha(1)} fill="none" stroke={hot(1)} strokeWidth="2"><path d="M142 135 481 207M129 158 481 207M162 112 481 207" strokeDasharray="5 5"/><path d="M484 209l15 12h-30Z" fill={hot(1)}/></g>
      <g className="plot-layer" opacity={alpha(2)} fill="none" stroke={hot(2)}><ellipse cx="321" cy="165" rx="60" ry="42" strokeWidth="2" strokeDasharray="4 6"/><circle cx="321" cy="165" r="7" fill={hot(2)}/></g>
      {!compact && <g className="plot-text"><text x="47" y="36">火山の断面</text>{!annotated&&<><text x="368" y="244">観測者</text><text x="50" y="273">縮尺なし</text></>}</g>}
    </>}
    {visual === 'orbit' && <>
      <circle cx="311" cy="308" r="151" fill={'url(#'+id+'planet)'} stroke="#7bc5ce" strokeWidth="2"/>
      <path d="M42 165Q312 30 558 115" fill="none" stroke="#66818e" strokeDasharray="7 8"/>
      <g className="plot-layer" opacity={alpha(0)} stroke={hot(0)} fill="#15364c" strokeWidth="2">
        <rect x="242" y="56" width="123" height="39" rx="6"/><rect x="276" y="44" width="55" height="62" rx="5" fill="#244c5f"/>
        <path d="M236 65h40m55 0h39M250 56v39m95-39v39"/><path d="m296 76 8-12 10 12-10 12Z" fill={warm} stroke={warm}/>
      </g>
      <g className="plot-layer" opacity={alpha(1)} stroke={hot(1)} fill="none" strokeWidth="2">
        <path d="M353 99q76 26 55 106" strokeDasharray="5 5"/><path d="m399 202 7 13 12-9"/><circle cx="409" cy="178" r="8" fill={warm}/>
      </g>
      <g className="plot-layer" opacity={alpha(2)} stroke={hot(2)} fill="none" strokeWidth="2"><path d="M237 227h122m-100 0-18 25h35l-17-25m80 0-17 25h35l-18-25"/><circle cx="299" cy="225" r="8" fill={hot(2)}/></g>
      {!compact && <g className="plot-text"><text x="49" y="39">軌道</text><text x="303" y="271">地上対照</text><text x="455" y="267">縮尺なし</text></g>}
    </>}
    {visual === 'scroll' && <>
      <g className="plot-layer" opacity={alpha(0)} fill="none" stroke={hot(0)} strokeWidth="2">
        {[18,30,43,58,70].map((r,i) => <ellipse key={r} cx={165+i*1.3} cy="135" rx={r} ry={r*.86}/>)}
        <path d="M85 135h161m-80-70v140" strokeDasharray="5 5"/>
      </g>
      <g className="plot-layer" opacity={alpha(1)} fill="none" stroke={hot(1)} strokeWidth="2"><path d="M244 87C303 29 331 217 381 126M244 131q63-47 137 24M241 182q63 10 140 2" strokeDasharray="5 5"/></g>
      <g className="plot-layer" opacity={alpha(2)} stroke={hot(2)} strokeWidth="2"><path d="M383 77l130-12 14 142-144 14Z" fill="#4e4b3a"/><path d="m405 107 83-9m-79 31 70-7m-69 34 85-9m-81 35 77-7" strokeDasharray="5 4"/></g>
      {!compact && <g className="plot-text"><text x="128" y="247">断層</text><text x="409" y="247">展開した面</text></g>}
    </>}
    {visual === 'coast' && <>
      <path d="M42 48H557V244H42Z" fill={'url(#'+id+'sea)'}/>
      <path d="M42 48H557V69l-63 23-62 24-59 12-54 39-58 14-79-13-72 35-68 21Z" fill="#314d4f" stroke="#96c6b8" strokeWidth="2"/>
      <path d="M45 231 110 218 185 179 260 195 311 188 379 146 443 133 510 99 553 86M45 250 132 239 192 205 271 212 335 210 407 166 458 152 558 105" stroke="#72b4bd" fill="none" opacity=".5"/>
      {[145,303,442].map((x,i) => <g className="plot-layer" opacity={alpha(i)} key={x} stroke={hot(i)} fill="none"><circle cx={x} cy={i===2?123:183} r="13"/><circle cx={x} cy={i===2?123:183} r="4" fill={hot(i)}/></g>)}
      {!compact && <g className="plot-text"><text x="50" y="37">地形模式</text><text x="454" y="264">縮尺なし</text></g>}
    </>}
    {visual === 'water' && <>
      <path d="M35 62q91 3 131 87 41 66 119 20 75-45 134-42 52 1 145 69v54H35Z" fill="#315354" stroke="#85a99d" strokeWidth="2"/>
      <path d="M37 174q78-13 129 22t113 9q72-39 144-38t141 41v41H37Z" fill="#256a81"/>
      <path d="M37 181q72-14 131 25t111 8q70-40 144-38t141 42" fill="none" stroke="#94d9e4" strokeWidth="2"/>
      {[142,303,460].map((x,i) => <g className="plot-layer" opacity={alpha(i)} key={x} stroke={hot(i)} fill="none"><path d={'M'+x+' 86v105'} strokeDasharray="5 5"/><circle cx={x} cy="86" r="10"/><circle cx={x} cy="191" r="4" fill={hot(i)}/></g>)}
      {!compact && <g className="plot-text"><text x="50" y="37">水と地形</text><text x="452" y="268">縮尺なし</text></g>}
    </>}
    {visual === 'grid' && <>
      <path d="M90 146h420M302 146V69m0 77v77" fill="none" stroke="#80acc1" strokeWidth="2" strokeDasharray="8 5"/>
      {[100,300,500].map((x,i) => <g className="plot-layer" opacity={alpha(i)} key={x} stroke={hot(i)} fill="#16354a" strokeWidth="2"><rect x={x-34} y="118" width="68" height="55" rx="10"/><path d={'M'+(x-13)+' 145h26m-13-13v26'}/></g>)}
      <circle cx="302" cy="64" r="17" fill="none" stroke="#60969f"/><circle cx="302" cy="223" r="17" fill="none" stroke="#60969f"/>
      {!compact && <g className="plot-text"><text x="65" y="207">設備</text><text x="261" y="207">配電網</text><text x="467" y="207">接続先</text></g>}
    </>}
    {(visual === 'flow' || visual === 'region') && <>
      {visual === 'region' ?
        <g fill="none" stroke="#7fb4bc"><path d="M97 140q20-87 136-67 67 17 109-26 91-6 132 71t-14 100q-93 55-153 10-61-32-92-9-77 33-118-79Z" opacity=".7"/><path d="M121 141q24-64 109-48 62 15 108-21 78-7 104 49t-11 79q-57 33-114 7-65-30-103-10t-93-56Z" opacity=".55"/><path d="M145 139q18-46 77-27 65 20 125-18 47-8 66 35t-1 50q-29 29-92 6-66-24-101-5t-74-41Z" opacity=".4"/></g> :
        <g stroke="#658da3" fill="none" strokeWidth="2"><path d="M128 144h341m-266-10 11 10-11 10m173-20 11 10-11 10"/>{[128,300,472].map((x,i) => <g key={x} className="plot-layer" opacity={alpha(i)} stroke={hot(i)}><circle cx={x} cy="144" r="41" fill="#16334a"/><path d={'M'+(x-13)+' 144h26m-13-13v26'}/></g>)}</g>}
      {!compact && visual === 'flow' && <g className="plot-text"><text x="105" y="219">仕組み</text><text x="275" y="219">可能性</text><text x="442" y="219">条件</text></g>}
    </>}
    {callout&&(()=>{
      const [x,y,label]=callout
      const right=x<415
      const textX=x+(right?46:-46)
      return <g className="plate-callout">
        <circle cx={x} cy={y} r="10"/>
        <path d={`M${x} ${y} l${right?36:-36} -29 h${right?10:-10}`}/>
        <text x={textX} y={y-36} textAnchor={right?'start':'end'}>{label}</text>
      </g>
    })()}
  </svg>
}
export function worldScenes(world: World): Scene[] {
  if (world.scenes.length) return world.scenes
  const specific = domainScenes[world.visual]
  if (world.origin === 'existing' && specific) return specific
  if (world.id === 'ai-revisit') return [
    { label:'観測済み', change:'記録の残る航路を開く', effect:'位置と時刻が対応する部分だけを、別の遠征と比べる材料にする。' },
    { label:'未観測', change:'測れなかった場所を残す', effect:'値の無い場所を塗りつぶさず、入り口に着かなかった場合と記録を回収できなかった場合を分けて残す。' },
    { label:'次の遠征', change:'再訪地点を選ぶ', effect:world.uncertainty },
  ]
  return [
    {label:'場面',change:'どんな世界か',effect:world.description},
    {label:'役割',change:'自分なら何をするか',effect:world.role},
    {label:'成立条件',change:'どうすれば確かめられるか',effect:world.uncertainty},
  ].filter(scene => scene.effect)
}

export function VisualStage({ visual, scenes, reduce = false, playLabel = '順に見る' }: { visual: Visual; scenes: Scene[]; reduce?: boolean; playLabel?: string }) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const scene = scenes[step] || scenes[0]
  useEffect(() => {
    if (!playing || scenes.length < 2) return
    const timer = window.setTimeout(() => {
      if (step >= scenes.length - 1) setPlaying(false)
      else setStep(step + 1)
    }, reduce ? 4200 : 3400)
    return () => clearTimeout(timer)
  }, [step, playing, scenes.length, reduce])
  return <div className="visual-stage">
    {scene && <div className="stage-controls">
      <div className="scene-row" aria-label="表示する場面">
        {scenes.map((item,i) => <button key={i} className="scene-button" aria-pressed={i===step} onClick={() => {setPlaying(false);setStep(i)}}>
          <span className="scene-number">{String(i+1).padStart(2,'0')}</span>{item.label}
        </button>)}
        {scenes.length>1 && <button type="button" className="icon-button scene-play" aria-label={playing ? '一時停止' : playLabel} title={playing ? '一時停止' : playLabel}
          onClick={() => {if (!playing && step>=scenes.length-1) setStep(0);setPlaying(!playing)}}>{playing ? <Pause size={16}/> : <Play size={16}/>}</button>}
      </div>
      <div className="scene-copy" key={step} aria-live={playing?'off':'polite'}>
        <ArrowRight size={18}/><div><strong>{scene.change}</strong><p>{scene.effect}</p></div>
      </div>
    </div>}
    {visual!=='flow'&&<div className="stage-art">
      <Diagram visual={visual} step={step}/>
      <div className="art-legend">{labels[visual]} · 模式図</div>
      {scenes.length > 1 && <div className="stage-counter">{step+1} / {scenes.length}</div>}
    </div>}
  </div>
}
