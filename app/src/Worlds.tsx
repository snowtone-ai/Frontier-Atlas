import { useState } from 'react'
import { ArrowRight, ChevronRight, Compass, Globe2, Plus, Search, Sparkles } from 'lucide-react'
import type { Card, Note, Personal, World } from './model.ts'
import { originLabels, searchMatch, worldRef } from './model.ts'
import { Diagram, VisualStage, worldScenes } from './visuals.tsx'
import { Back, Badge, Empty, Evaluation, Field, Save, Sheet } from './ui.tsx'

type GalleryProps = { worlds: World[]; personal: Personal; onWorld:(id:string)=>void; create:()=>void; compare:()=>void }
export function Worlds({worlds, personal, onWorld, create, compare}:GalleryProps) {
  const [query,setQuery]=useState('')
  const [origin,setOrigin]=useState('')
  const [unrated,setUnrated]=useState(false)
  const [mode,setMode]=useState<'gallery'|'list'>('gallery')
  const filtered=worlds.filter(world=>(!origin||world.origin===origin)&&(!unrated||!personal.notes[worldRef(world.id)]?.interest)
    &&searchMatch(query,[world.title,world.description,world.role,originLabels[world.origin]]))
  return <div className="inner worlds-page">
    <div className="section-head page-heading split">
      <div><div className="eyebrow"><Globe2 size={17}/> WORLDS</div><h1 tabIndex={-1} data-route-focus>未来を訪ねる</h1><p>世界を動かす仕組みと、そこで自分が担いたい役割を比べる。</p></div>
      <button className="button primary" onClick={create}><Plus size={18}/>自分の構想を描く</button>
    </div>
    <div className="world-toolbar panel">
      <label className="search-input"><Search size={18}/><input aria-label="世界を検索" value={query} onChange={e=>setQuery(e.target.value)} placeholder="世界の名前・内容を検索"/></label>
      <div className="chips">{[['','すべて'],...Object.entries(originLabels)].map(([key,label])=><button key={key} className="chip" aria-pressed={origin===key} onClick={()=>setOrigin(key)}>{label}</button>)}</div>
      <label className="check-field"><input type="checkbox" checked={unrated} onChange={e=>setUnrated(e.target.checked)}/>未評価</label>
    </div>
    <div className="results-head worlds-results">
      <span><strong>{filtered.length}</strong> / {worlds.length} 世界</span>
      <div className="tool-group"><button className="plain-button" onClick={compare}>コレクションで比較 <ArrowRight size={15}/></button>
      <div className="segmented"><button aria-pressed={mode==='gallery'} onClick={()=>setMode('gallery')}>ギャラリー</button><button aria-pressed={mode==='list'} onClick={()=>setMode('list')}>一覧</button></div></div>
    </div>
    {!filtered.length&&<Empty title="一致する世界がありません"><button className="button secondary" onClick={()=>{setOrigin('');setQuery('');setUnrated(false)}}>すべて表示</button></Empty>}
    {mode==='gallery'?<div className="world-grid">
      {filtered.map(world=><button key={world.id} className="world-card panel" data-journey={world.id} onClick={()=>onWorld(world.id)}>
        <div className="world-card-visual">
          {world.id==='expedition'?<img src="/images/under-ice-small.webp" width="768" height="512" loading="lazy" alt="氷棚を探索する潜航機のAI生成構想画"/>:<Diagram compact visual={world.visual}/>}
          <Badge tone={world.origin==='ai'?'violet':world.origin==='user'?'amber':'mint'}>{originLabels[world.origin]}</Badge>
        </div>
        <div className="world-card-copy"><h2>{world.title}</h2><p>{world.description}</p><span className="world-enter">世界を訪ねる <ArrowRight size={17}/></span></div>
      </button>)}
    </div>:<ul className="record-list panel">{filtered.map(world=><li key={world.id}><button className="record-button" data-journey={world.id} onClick={()=>onWorld(world.id)}>
      <Globe2 size={20}/><span className="record-text"><strong>{world.title}</strong><small>{originLabels[world.origin]} · {world.description}</small></span><ChevronRight size={16}/>
    </button></li>)}</ul>}
  </div>
}
type WorldProps = { world:World; cards:Card[]; worlds:World[]; personal:Personal; back:()=>void; save:()=>void; note:(value:Note)=>void;
  onCard:(id:string)=>void; onWorld:(id:string)=>void; add:()=>void; edit:()=>void; compare:()=>void }
export function WorldDetail({world,cards,worlds,personal,back,save,note,onCard,onWorld,add,edit,compare}:WorldProps) {
  const ref=worldRef(world.id)
  const leads=worlds.filter(item=>item.id!==world.id&&item.visual!==world.visual).slice(0,3)
  const members=Array.from(new Set([...world.anchors,...world.members])).map(id=>cards.find(card=>card.id===id)).filter((item):item is Card=>Boolean(item))
  const [all,setAll]=useState(false)
  return <div className="inner detail-page world-detail">
    <Back onClick={back}>未来の世界へ</Back>
    <header className="detail-head">
      <div className="eyebrow"><Globe2 size={16}/> WORLDS <span> / </span> {originLabels[world.origin]}</div>
      <h1 tabIndex={-1} data-route-focus style={{viewTransitionName:'selected-title'}}>{world.title}</h1>
      <p>{world.description}</p>
      <div className="badges"><Badge tone={world.origin==='ai'?'violet':'mint'}>{originLabels[world.origin]}</Badge><Badge>定性的なシナリオ</Badge></div>
    </header>
    <div className="detail-grid">
      <div><VisualStage key={world.id} visual={world.visual} scenes={worldScenes(world)} reduce={personal.reduce} playLabel="場面を順に見る"/>
        <div className="panel panel-padding world-research"><h2>世界を支える知識</h2>
          <p>{world.evidence||'根拠の記録を追加できます。'}</p>
          {members.length?<ul className="record-list">{members.slice(0,all?undefined:5).map(card=><li key={card.id}><button className="record-button" data-journey={card.id} onClick={()=>onCard(card.id)}>
            <Compass size={18}/><span className="record-text"><strong>{card.title}</strong><small>{card.facet} · ATLASで原典を確認</small></span><ArrowRight size={15}/>
          </button></li>)}</ul>:<p className="muted">参照できる調査カードがありません。</p>}
          {members.length>5&&<button className="plain-button" onClick={()=>setAll(!all)}>{all?'先頭5件を表示':`全 ${members.length} 件を表示`}</button>}
          {members.length<new Set([...world.anchors,...world.members]).size&&<p className="muted">一部の元情報が見つかりません。元のカタログを読み込めます。</p>}
        </div>
      </div>
      <aside className="detail-aside">
        <section className="panel panel-padding">
          <div className="action-pair"><Save saved={personal.saved.includes(ref)} toggle={save}/><button className="button secondary" onClick={add}><Plus size={18}/>LABに追加</button></div>
          <h3>この世界への評価</h3><Evaluation note={personal.notes[ref]} onChange={note}/>
          <button className="plain-button" onClick={compare}>コレクションで比較 <ArrowRight size={15}/></button>
          {world.origin!=='existing'&&world.id.startsWith('user-')&&<button className="button secondary" onClick={edit}>構想を編集</button>}
        </section>
        <section className="panel panel-padding">
          <h3>まだ確かめたいこと</h3><p>{world.uncertainty||'未記入'}</p>
          <h3>自分が担う役割</h3><p>{world.role||'未記入'}</p>
        </section>
        <section className="panel panel-padding">
          <h3>別の領域も訪ねる</h3>
          {leads.map(item=><button key={item.id} className="connection-row" data-journey={item.id} onClick={()=>onWorld(item.id)}><span><small>{originLabels[item.origin]}</small>{item.title}</span><ArrowRight size={16}/></button>)}
        </section>
      </aside>
    </div>
  </div>
}

export function WorldEditor({world, close, save, cards}: { world: World; close:()=>void; save:(world:World)=>void; cards:Card[] }) {
  const [draft,setDraft]=useState(world)
  const [query,setQuery]=useState('')
  const change=(key:keyof World,value:string)=>setDraft(current=>({...current,[key]:value}))
  return <Sheet title={world.origin==='ai'?'AIの構想を確認':'自分の世界を描く'} description="構想と調査の根拠を分けて記録し、いつでも追記できます。" close={close} wide>
    <form onSubmit={e=>{e.preventDefault();if(draft.title.trim()&&draft.description.trim())save({...draft,title:draft.title.trim(),description:draft.description.trim()})}}>
      <Field label="世界の名前"><input required value={draft.title} onChange={e=>change('title',e.target.value)}/></Field>
      <Field label="世界で変わること"><textarea rows={3} required value={draft.description} onChange={e=>change('description',e.target.value)}/></Field>
      <div className="rating-line">
        <Field label="自分が担う役割"><textarea rows={2} value={draft.role} onChange={e=>change('role',e.target.value)}/></Field>
        <Field label="根拠・メモ"><textarea rows={2} value={draft.evidence} onChange={e=>change('evidence',e.target.value)}/></Field>
      </div>
      <Field label="前提・確かめたいこと"><textarea rows={2} value={draft.uncertainty} onChange={e=>change('uncertainty',e.target.value)}/></Field>
      <Field label="表示する模式図"><select value={draft.visual} onChange={e=>change('visual',e.target.value)}>
        {Object.entries({flow:'仕組み',ice:'氷棚',volcano:'山',orbit:'軌道',scroll:'資料',coast:'海岸',grid:'電力',water:'水',region:'領域'}).map(([id,label])=><option key={id} value={id}>{label}</option>)}
      </select></Field>
      <details className="coverage"><summary>構成要素を選ぶ（{draft.members.length}件）</summary>
        <div className="chips">{draft.members.map(id=><button key={id} type="button" className="chip" onClick={()=>setDraft({...draft,members:draft.members.filter(member=>member!==id),anchors:draft.anchors.filter(anchor=>anchor!==id)})}>{cards.find(row=>row.id===id)?.title||'元情報が見つからない'} · 外す</button>)}</div>
        <Field label="調査カードを検索"><input value={query} onChange={e=>setQuery(e.target.value)}/></Field>
        <ul className="command-results">{cards.filter(card=>!draft.members.includes(card.id)&&searchMatch(query,[card.title,card.original])).slice(0,12).map(card=><li key={card.id}>
          <button type="button" className="record-button" onClick={()=>setDraft({...draft,members:[...draft.members,card.id]})}>{card.title}<Plus size={15}/></button>
        </li>)}</ul>
      </details>
      <details className="coverage"><summary>場面を編集（{draft.scenes.length}件）</summary>
        {draft.scenes.map((scene,i)=><div className="scene-form" key={i}>
          {(['label','change','effect'] as const).map((key,j)=><Field key={key} label={['場面名','場面の変化','場面の説明'][j]}><input value={scene[key]} onChange={e=>setDraft({...draft,scenes:draft.scenes.map((old,index)=>i===index?{...old,[key]:e.target.value}:old)})}/></Field>)}
          <button type="button" className="plain-button danger" onClick={()=>setDraft({...draft,scenes:draft.scenes.filter((_,index)=>index!==i)})}>この場面を外す</button>
        </div>)}
        <button type="button" className="button secondary" onClick={()=>setDraft({...draft,scenes:[...draft.scenes,{label:'',change:'',effect:''}]})}><Plus size={16}/>場面を追加</button>
      </details>
      <div className="dialog-actions"><button type="button" className="button ghost" onClick={close}>キャンセル</button><button className="button primary"><Sparkles size={17}/>世界を保存</button></div>
    </form>
  </Sheet>
}
