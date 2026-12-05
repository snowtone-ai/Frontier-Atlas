import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, Atom, BookOpen, Boxes, ChevronRight, Compass, Crosshair,
  Globe2, Import, Layers3, List, LoaderCircle, Map as MapIcon, Search, Shuffle, Plus, X, ArrowDown,
} from 'lucide-react'
import type { Card, Catalog, Detail, Filters, Note, Personal } from './model.ts'
import { accessLabels, emptyFilters, evidenceStates, filterCards, interests, pickUnseen, scopes } from './model.ts'
import { Diagram } from './visuals.tsx'
import { Back, Badge, Empty, Evaluation, Field, LinkOut, PageIntro, Save } from './ui.tsx'
import { SurveyMap } from './SurveyMap.tsx'
import { atlasReadings } from './atlas-readings.ts'
import { ReadingDiagram } from './ReadingDiagram.tsx'

const startCard='codex/step-6-expansion/ex-04'
const tint = ['mint','blue','amber','violet','rose','olive']

type AtlasProps = {
  catalog: Catalog; personal: Personal; local: boolean; navigate: (space: 'atlas'|'worlds'|'collection', id?: string)=>void;
  filter: (filters: Filters)=>void; importCatalog: ()=>void; notify: (message: string)=>void;
}
export function Atlas({catalog,personal,local,navigate,filter,importCatalog,notify}:AtlasProps) {
  const filters=personal.filters
  const found=filterCards(catalog.cards,filters,personal)
  const [view,setView]=useState<'map'|'list'>(()=>sessionStorage.getItem('atlas-view')==='list'?'list':'map')
  const [limit,setLimit]=useState(30)
  const [allFacets,setAllFacets]=useState(false)
  const [showFilters,setShowFilters]=useState(false)
  const section=useRef<HTMLElement>(null)
  const featured=catalog.cards.find(card=>card.id===startCard)
  const scopeGroups=Object.entries(scopes).filter(([key])=>catalog.cards.some(card=>card.scope===key))
  const facets=[...new Set(catalog.cards.map(card=>card.facet))].sort((a,b)=>a.localeCompare(b,'ja'))
  const facetBase=filterCards(catalog.cards,{...filters,facet:''},personal)
  const facetGroups=facets.map(name=>({name, cards:facetBase.filter(card=>card.facet===name)}))
    .sort((a,b)=>b.cards.length-a.cards.length || a.name.localeCompare(b.name,'ja'))
  const visibleGroups=facetGroups.filter(group=>group.cards.length)
  const showMap=view==='map'&&!filters.facet&&!filters.query.trim()
  const filterCount=Object.entries(filters).filter(([key,value])=>key!=='query' && value).length
  useEffect(()=>{sessionStorage.setItem('atlas-view',view)},[view])
  useEffect(()=>{setLimit(30)},[filters])
  const update=(part:Partial<Filters>)=>filter({...filters,...part})
  function openFacet(facet:string) {
    update({facet})
    setView('list')
    requestAnimationFrame(()=>section.current?.querySelector<HTMLElement>('.results-head')?.focus())
  }
  function discover() {
    const next=pickUnseen(found.length? found : catalog.cards,personal.seen)
    if(next) navigate('atlas',next.id)
    else notify('探索できる項目がありません。')
  }
  return <div className="atlas-shell">
    <section className="exploration" id="exploration" ref={section} tabIndex={-1} aria-labelledby="explore-title">
      <PageIntro id="explore-title" title="未来につながる研究を探す" description="気になる分野や言葉から調査カードを開き、どんな工夫で、何が分かったのかを見てみましょう。"/>
      <div className="atlas-grid">
        {featured&&<aside className="atlas-start" aria-labelledby="atlas-start-title">
          <div><p className="section-kicker">初めて読むなら</p><h2 id="atlas-start-title">{atlasReadings[featured.id]?.question||featured.title}</h2>
            <button className="button primary field-note-link start-reading" aria-label={featured.title} data-journey={featured.id} onClick={()=>navigate('atlas',featured.id)}>{featured.title} <ArrowRight size={17}/></button>
          </div>
          <Diagram visual={featured.visual} compact cover/>
        </aside>}
        <div className="explorer panel">
          <div className="explorer-intro"><h2>分野やキーワードから探す</h2></div>
          <div className="search-bar">
            <div className="search-input"><Search size={19}/><input aria-label="カタログを検索" placeholder="名称・原語・分野" value={filters.query}
              onChange={event=>{update({query:event.target.value});if(event.target.value) setView('list')}}/>{filters.query&&<button className="icon-button" aria-label="検索語を消す" onClick={()=>update({query:''})}><X size={15}/></button>}</div>
            <div className="segmented" role="group" aria-label="カタログ表示">
              <button aria-pressed={showMap} onClick={()=>{setView('map');update({facet:'',query:''})}}><MapIcon size={16}/>地図</button>
              <button aria-pressed={!showMap} onClick={()=>setView('list')}><List size={16}/>一覧</button>
            </div>
          </div>
          <div className="chips" aria-label="調査対象の種類">
            <button className="chip" aria-pressed={!filters.scope} onClick={()=>update({scope:''})}>すべて</button>
            {scopeGroups.map(([key,name])=><button key={key} className="chip" aria-pressed={filters.scope===key} onClick={()=>update({scope:filters.scope===key?'':key})}>{name}</button>)}
          </div>
          <div className="results-head" tabIndex={-1}>
            <span role="status">該当 <strong>{found.length}</strong> / {catalog.cards.length} 件 {filters.facet && <span className="facet-label">· {filters.facet}</span>}</span>
            {(filterCount>0||filters.query)&&<button className="plain-button" onClick={()=>filter(emptyFilters)}>条件を解除</button>}
            <div className="discover-tools">
              <button className="button ghost" aria-expanded={showFilters} aria-controls={showFilters?'atlas-filters':undefined} onClick={()=>setShowFilters(!showFilters)}>
                <Layers3 size={17}/>絞り込む{filterCount>0&&`（${filterCount}）`}
              </button>
            </div>
          </div>
          {showFilters&&<div className="atlas-filters" id="atlas-filters">
            <Field label="分類"><select value={filters.facet} onChange={e=>update({facet:e.target.value})}><option value="">すべて</option>{facets.map(f=><option key={f}>{f}</option>)}</select></Field>
            <Field label="検証状態"><select value={filters.state} onChange={e=>update({state:e.target.value})}><option value="">すべて</option>{Object.entries(evidenceStates).map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></Field>
            <Field label="成熟度・段階"><select value={filters.maturity} onChange={e=>update({maturity:e.target.value})}><option value="">すべて</option>{[...new Set(catalog.cards.map(row=>row.maturity))].sort().map(x=><option key={x}>{x}</option>)}</select></Field>
            <Field label="原典の取得状態"><select value={filters.access} onChange={e=>update({access:e.target.value})}><option value="">すべて</option>{Object.entries(accessLabels).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field>
            <Field label="自分の興味"><select value={filters.interest} onChange={e=>update({interest:e.target.value})}><option value="">すべて</option>{[...interests,'未評価'].map(v=><option key={v}>{v}</option>)}</select></Field>
            <label className="check-field"><input type="checkbox" checked={filters.unread} onChange={e=>update({unread:e.target.checked})}/> 未閲覧だけ</label>
          </div>}
          {showMap&&visibleGroups.length>0&&<>
            <SurveyMap groups={visibleGroups.slice(0,6)} seen={personal.seen} onSelect={openFacet}/>
            {visibleGroups.length>6&&<button className="button ghost map-more" aria-expanded={allFacets} onClick={()=>setAllFacets(!allFacets)}>{allFacets?'分類を閉じる':`全 ${visibleGroups.length} 分類`}</button>}
            {allFacets&&<ul className="record-list">{visibleGroups.slice(6).map(group=><li key={group.name}>
              <button className="record-button" onClick={()=>openFacet(group.name)}><span className="record-text">{group.name}</span><small>{group.cards.length}</small><ChevronRight size={14}/></button>
            </li>)}</ul>}
          </>}
          {!found.length?<Empty title="この条件に一致する項目がありません"><button className="button secondary" onClick={()=>filter(emptyFilters)}>すべて表示</button></Empty>:
            !showMap&&<ul className="record-list">
              {found.slice(0,limit).map(card=><li key={card.id}><button className="record-button" data-journey={card.id} onClick={()=>navigate('atlas',card.id)}>
                <span className={'record-icon tone-'+card.visual}>{card.scope==='research'?<Atom size={20}/>:card.scope==='industry'?<Boxes size={20}/>:<Globe2 size={20}/>}</span>
                <span className="record-text"><strong>{card.title}</strong><small>{card.original!==card.title?card.original+' · ':''}{card.facet}</small></span>
                <span className="row-state">{personal.seen[card.id]?'閲覧済み':'未閲覧'}</span><ChevronRight size={16}/>
              </button></li>)}
            </ul>}
          {!showMap&&limit<found.length&&<button className="button secondary map-more" onClick={()=>setLimit(limit+30)}>さらに表示（残り {found.length-limit} 件）</button>}
        </div>
        <aside className="atlas-aside">
          <div className="panel field-note" aria-label="ほかの読み口">
            <h2>ほかの調査を読む</h2>
            {['codex/step-6-expansion/ex-03','codex/step-6-closure-orbit/cl-orbital-seed'].map((id,i)=>{
              const card=catalog.cards.find(row=>row.id===id)
              return card&&<button key={id} className="field-note-link" data-journey={id} onClick={()=>navigate('atlas',id)}>
                <span className={'tiny-index '+tint[i+1]}><Crosshair size={15}/></span><span>{card.title}</span><ArrowRight size={16}/>
              </button>
            })}
            <button className="field-note-link" onClick={discover}><Compass size={17}/><span>未閲覧から選ぶ</span><ArrowRight size={16}/></button>
            <button className="field-note-link" onClick={()=>{const selected=pickUnseen(catalog.cards,{});if(selected)navigate('atlas',selected.id)}}><Shuffle size={16}/><span>全分野からランダムに選ぶ</span><ArrowRight size={16}/></button>
          </div>
          <div className="atlas-meta panel">
            <span><i className="status-dot"/>{local?'端末内カタログ':'公開カタログ'}</span>
            <button className="button ghost" onClick={importCatalog} aria-label={local?'カタログの管理':'STEP 6 全件を読み込む'} title="調査カタログ"><Import size={17}/><span>管理</span></button>
          </div>
        </aside>
      </div>
    </section>
  </div>
}

type DetailProps = {
  card: Card; catalog: Catalog; detail?: Detail; error: string; retry:()=>void; personal: Personal;
  onBack:()=>void; onCard:(id:string)=>void; onWorld:(id:string)=>void; add:()=>void; save:()=>void; note:(changes: Partial<Note>)=>void;
}
export function AtlasDetail({card,catalog,detail,error,retry,personal,onBack,onCard,onWorld,add,save,note}:DetailProps) {
  const [showAi,setShowAi]=useState(false)
  const [showUser,setShowUser]=useState(false)
  const [graph,setGraph]=useState(false)
  const [selectedSource,setSelectedSource]=useState('')
  const [showAll,setShowAll]=useState(false)
  const sourceSection=useRef<HTMLElement>(null)
  const evidenceDetails=useRef<HTMLDetailsElement>(null)
  const findings=useRef<HTMLElement>(null)
  const reading=atlasReadings[card.id]
  const sources=detail?.sources || []
  const visible=showAll?sources:sources.slice(0,6)
  const ownLinks=personal.boards.flatMap(board=>board.edges.map(edge=>({
    id:board.id+':'+edge.id,from:board.nodes.find(node=>node.id===edge.from)?.ref,to:board.nodes.find(node=>node.id===edge.to)?.ref,
    type:edge.label,note:board.title,confidence:'自分の関係',layer:'user' as const,evidence:[],
  })))
  const links=[...catalog.relations,...ownLinks].filter(link=>(link.from===card.id||link.to===card.id)&&
    (link.layer==='research'||link.layer==='ai'&&showAi||link.layer==='user'&&showUser))
  const cardMap=new Map(catalog.cards.map(item=>[item.id,item]))
  const sameFacet=catalog.cards.filter(item=>item.id!==card.id&&item.facet===card.facet&&!links.some(link=>link.from===item.id||link.to===item.id)).slice(0,4)
  const far=pickUnseen(catalog.cards.filter(item=>item.id!==card.id),personal.seen,card.facet,()=>0.27)
  function jump(target:HTMLElement|null|undefined) {
    target?.scrollIntoView({block:'start'})
    target?.focus({preventScroll:true})
  }
  function locateSource(id:string) {
    setShowAll(true)
    setSelectedSource(id)
    requestAnimationFrame(()=>jump(sourceSection.current?.querySelector<HTMLElement>('.source-active')||sourceSection.current))
  }
  function showSources() {
    if(evidenceDetails.current)evidenceDetails.current.open=true
    jump(sourceSection.current)
  }
  return <div className="inner detail-page">
    <Back onClick={onBack}>調査地図へ</Back>
    <header className="detail-head">
      <div className="eyebrow"><Compass size={16}/> {scopes[card.scope]||'未分類'} <span> / </span> {card.facet}</div>
      <h1 tabIndex={-1} data-route-focus style={{viewTransitionName:'selected-title'}}>{card.title}</h1>
      {reading&&<p className="reading-question">{reading.question}</p>}
    </header>
    <div className="detail-grid atlas-detail-grid">
      <article className="atlas-reading">
        {reading&&<section className="reading-intro" aria-label="まず知っておくこと">
          <p>{reading.intro}</p>
          <p className="reading-term"><strong>{reading.term[0]}</strong><span>{reading.term[1]}</span></p>
          <div className="reading-jumps">
            <button className="button primary" onClick={()=>jump(document.getElementById('mechanism-title'))}>仕組みを図で見る <ArrowDown size={16}/></button>
            <button className="button ghost" onClick={()=>jump(findings.current)}>研究で分かったこと <ArrowDown size={16}/></button>
          </div>
        </section>}
        {reading&&<ReadingDiagram diagram={reading.diagram} visual={card.visual}/>}
        {reading&&<section className="reading-findings" ref={findings} tabIndex={-1}>
          <div><h2>研究で分かったこと</h2><p>{reading.result}</p></div>
          <div><h3>この研究から言える範囲</h3><p>{reading.limit}</p></div>
        </section>}
        {error?<Empty title={error} error><button className="button secondary" onClick={retry}>再読み込み</button></Empty>:
          !detail?<div className="loading-panel" role="status"><LoaderCircle className="spinner" size={24}/><span className="sr-only">原典を読み込み中</span></div>:
          !reading&&<section className="reading-findings">
            <div><h2>{card.scope==='legacy'?'旧カタログの記録':'仕組みと用途'}</h2>
              <p>{[detail.mechanism,detail.change].filter(Boolean).join(' ')||'原典と調査時の記録を参照できます。'}</p>
            </div>
            {(detail.condition||detail.limit)&&<div><h3>読むときに確かめること</h3><p>{[detail.condition,detail.limit].filter(Boolean).join(' ')}</p></div>}
          </section>}
        {detail&&<section className="panel evidence" ref={sourceSection} tabIndex={-1} aria-labelledby="sources-title">
          <div className="section-head"><h2 id="sources-title">根拠と原典</h2></div>
          <details ref={evidenceDetails} className="reading-evidence" open={reading?undefined:true}>
            <summary>{sources.length?`調査記録と原典 ${sources.length} 件を確認する`:'調査記録を確認する'}</summary>
            {card.original!==card.title&&<p className="original-title">{card.original}</p>}
            <div className="badges"><Badge tone={card.state==='supported'?'mint':undefined}>{evidenceStates[card.state]||'不明'}</Badge><Badge>{card.maturity}</Badge><Badge>{detail.origin}</Badge></div>
            {detail.claims.length>0&&<ol className="claims">{detail.claims.map(claim=><li key={claim.id}>
              <div className="badges"><Badge tone={claim.state==='supported'?'mint':'amber'}>{evidenceStates[claim.state]||claim.state}</Badge><Badge>{claim.kind}</Badge></div>
              <p>{claim.text}</p>
              {claim.applies&&<small>適用範囲　{claim.applies}</small>}
              <div className="claim-links">{claim.evidence.map((item,i)=>{
                const source=sources.find(source=>source.id===item.sourceId)
                return <button key={i} className="plain-button" onClick={()=>locateSource(item.sourceId)} title={item.locator}>{source?.title || '出典'} <ChevronRight size={14}/></button>
              })}</div>
              {claim.refutation&&<details><summary>確認の条件</summary><p>{claim.refutation}</p></details>}
            </li>)}</ol>}
            {sources.length?<ul className="sources-list">{visible.map(source=><li key={source.id} tabIndex={-1} className={source.id===selectedSource?'source-active':''}>
              <LinkOut href={source.url}>{source.title}</LinkOut>
              <div><span>{accessLabels[source.access]||source.access}</span>{source.published&&<span>{source.published}</span>}{source.checked&&<span>確認日 {source.checked}</span>}</div>
              {source.limits&&<small>{source.limits}</small>}
              {selectedSource===source.id&&detail.claims.flatMap(claim=>claim.evidence).filter(item=>item.sourceId===source.id&&item.locator).map((item,i)=><small key={i}>{item.relation} · {item.locator}</small>)}
            </li>)}</ul>:<p className="muted">紐づく出典の記録はありません。</p>}
            {sources.length>6&&<button className="button secondary" onClick={()=>setShowAll(!showAll)}>{showAll?'出典を折りたたむ':`全 ${sources.length} 件の原典を表示`}</button>}
            {detail.coverage&&<details className="coverage"><summary>調査記録</summary><p>{detail.coverage.status} · {detail.coverage.searched} · {detail.coverage.region}</p><p>{detail.coverage.limits}</p></details>}
          </details>
        </section>}
      </article>
      <aside className="detail-aside">
        <div className="panel panel-padding card-actions">
          <h2>この調査を残す</h2>
          <div className="action-pair detail-actions"><Save saved={personal.saved.includes(card.id)} toggle={save}/><button className="button secondary" onClick={add}><Plus size={17}/>LABに追加</button></div>
          <details className="coverage"><summary>評価と自分のメモ</summary><Evaluation compact note={personal.notes[card.id]} onChange={note}/></details>
          {sources.length>0&&<button className="plain-button" onClick={showSources}><BookOpen size={16}/> 原典 {sources.length} 件を見る</button>}
        </div>
        <section className="panel panel-padding connections">
          <h2>関連する調査</h2>
          <div className="relation-filters"><label className="check-field"><input type="checkbox" checked={showAi} onChange={e=>setShowAi(e.target.checked)}/> AI仮説</label>
          <label className="check-field"><input type="checkbox" checked={showUser} onChange={e=>setShowUser(e.target.checked)}/> 自分の関係</label></div>
          {links.length>0&&<button className="plain-button" aria-expanded={graph} onClick={()=>setGraph(!graph)}>{graph?'関係図を閉じる':'関係図を表示'}</button>}
          {graph&&links.length>0&&<div className="relation-graph" aria-label="近傍関係図">
            <div className="relation-hub">{card.title}</div>
            {links.slice(0,8).map(link=>{
              const near=cardMap.get((link.from===card.id?link.to:link.from)||'')
              return near&&<button key={link.id} onClick={()=>onCard(near.id)} data-journey={near.id} className={'relation-node '+link.layer}>
                <small>{link.from===card.id?'→':'←'} {link.type}</small><strong>{near.title}</strong>
              </button>
            })}
          </div>}
          {links.slice(0,12).map(link=>{
            const to=cardMap.get((link.from===card.id?link.to:link.from)||'')
            return to&&<button key={link.id} className="connection-row" data-journey={to.id} onClick={()=>onCard(to.id)}>
              <span><small>{link.layer==='ai'?'AI仮説・':link.layer==='user'?'自分の関係・':''}{link.type} · {link.confidence}</small><strong>{to.title}</strong><small>{link.note}</small></span><ArrowRight size={16}/>
            </button>
          })}
          {sameFacet.length>0&&<div className="connection-group"><small>同じ分類の項目</small>{sameFacet.map(item=><button key={item.id} className="connection-row" data-journey={item.id} onClick={()=>onCard(item.id)}><span>{item.title}</span><ArrowRight size={15}/></button>)}</div>}
          {far&&<button className="connection-row" data-journey={far.id} onClick={()=>onCard(far.id)}><span><small>別の領域 · {far.facet}</small>{far.title}</span><ArrowRight size={15}/></button>}
        </section>
        <section className="related-worlds">
          {catalog.worlds.filter(world=>world.members.includes(card.id)||world.anchors.includes(card.id)).map(world=>
            <button key={world.id} className="side-link panel" data-journey={world.id} onClick={()=>onWorld(world.id)}><Globe2 size={21}/><span><strong>{world.title}</strong></span><ArrowRight size={16}/></button>)}
        </section>
      </aside>
    </div>
  </div>
}
