import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown, ArrowRight, Atom, Aperture, BookOpen, Boxes, ChevronRight, Compass,
  Focus, Globe2, Import, Layers3, List, Map as MapIcon, Search, Shuffle, Sparkles, Plus, X,
} from 'lucide-react'
import type { Card, Catalog, Detail, Filters, Note, Personal } from './model.ts'
import { accessLabels, emptyFilters, evidenceStates, filterCards, interests, pickUnseen, scopes } from './model.ts'
import { Diagram, VisualStage, detailScenes } from './visuals.tsx'
import { Back, Badge, Empty, Evaluation, Field, LinkOut, Save } from './ui.tsx'

const startCard='codex/step-6-expansion/ex-04'
const tint = ['mint','blue','amber','violet','rose','olive']
const mapVisual = ['ice','volcano','orbit','coast','grid','water','scroll','region'] as const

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
  const featuredGroups=allFacets ? facetGroups : facetGroups.slice(0,6)
  const filterCount=Object.entries(filters).filter(([key,value])=>key!=='query' && value).length
  useEffect(()=>{sessionStorage.setItem('atlas-view',view)},[view])
  useEffect(()=>{setLimit(30)},[filters])
  const update=(part:Partial<Filters>)=>filter({...filters,...part})
  function toMap() { section.current?.scrollIntoView({block:'start'});section.current?.focus({preventScroll:true}) }
  function discover() {
    const next=pickUnseen(found.length? found : catalog.cards,personal.seen)
    if(next) navigate('atlas',next.id)
    else notify('探索できる項目がありません。')
  }
  return <div className="atlas-shell">
    <section className="hero" aria-labelledby="hero-title">
      <picture className="hero-image"><source media="(max-width: 650px)" srcSet="/images/under-ice-small.webp"/>
        <img src="/images/under-ice.webp" width="1440" height="960" fetchPriority="high" alt="氷棚の下を進む無人探査機の構想イラスト"/>
      </picture>
      <div className="hero-shade"/>
      <div className="hero-content">
        <div className="eyebrow"><Aperture size={15}/> 未来探索アトラス</div>
        <h1 id="hero-title">まだ見ぬ世界の、<br/>手がかりを探す<span>。</span></h1>
        <p>実際の研究から可能性を見つける。<br className="desktop-break"/> 知識をつなぎ、自分が実現したい未来を描く。</p>
        <div className="hero-actions">
          <button className="button primary" onClick={toMap}>調査地図をひらく <ArrowDown size={17}/></button>
          {featured && <button className="button hero-secondary" data-journey={featured.id} onClick={()=>navigate('atlas',featured.id)}>氷棚の下を測る <ArrowRight size={17}/></button>}
        </div>
      </div>
      <div className="hero-caption"><span/> AI生成の構想画 · 極域探査</div>
    </section>

    <div className="atlas-meta">
      <span><i className="status-dot"/>{local?'STEP 6 · 端末内カタログ':'公開原典 · 抜粋カタログ'}</span>
      <span><b>{catalog.cards.length}</b> 調査・索引項目</span>
      <span><b>{catalog.worlds.length}</b> 未来の世界</span>
      <button className="plain-button import-link" onClick={importCatalog}><Import size={16}/>{local?'カタログの管理':'STEP 6 全件を読み込む'}</button>
    </div>

    <section className="exploration" id="exploration" ref={section} tabIndex={-1} aria-labelledby="explore-title">
      <div className="section-head split">
        <div><div className="eyebrow"><Compass size={16}/> ATLAS</div><h2 id="explore-title">調査領域をたどる</h2></div>
        <div className="discover-tools"><button className="icon-button" aria-label="領域横断でランダム" title="領域横断でランダム" onClick={()=>{const selected=pickUnseen(catalog.cards,{});if(selected)navigate('atlas',selected.id)}}><Shuffle size={16}/></button><button className="button secondary" onClick={discover}><Compass size={16}/> 未閲覧から発見</button></div>
      </div>
      <div className="atlas-grid">
        <div className="explorer panel">
          <div className="search-bar">
            <div className="search-input"><Search size={19}/><input aria-label="カタログを検索" placeholder="名称・原語・分野" value={filters.query}
              onChange={event=>{update({query:event.target.value});if(event.target.value) setView('list')}}/>{filters.query&&<button className="icon-button" aria-label="検索語を消す" onClick={()=>update({query:''})}><X size={15}/></button>}</div>
            <div className="segmented" role="group" aria-label="カタログ表示">
              <button aria-pressed={view==='map'} onClick={()=>{setView('map');if(filters.facet)update({facet:''})}}><MapIcon size={16}/>地図</button>
              <button aria-pressed={view==='list'} onClick={()=>setView('list')}><List size={16}/>一覧</button>
            </div>
          </div>
          <div className="chips" aria-label="調査対象の種類">
            <button className="chip" aria-pressed={!filters.scope} onClick={()=>update({scope:''})}>すべて</button>
            {scopeGroups.map(([key,name])=><button key={key} className="chip" aria-pressed={filters.scope===key} onClick={()=>update({scope:filters.scope===key?'':key})}>{name}</button>)}
            <button className="chip filter-toggle" aria-expanded={showFilters} onClick={()=>setShowFilters(!showFilters)}><Layers3 size={14}/> 条件{filterCount>0?' '+filterCount:''}</button>
          </div>
          {showFilters&&<div className="atlas-filters">
            <Field label="分類"><select value={filters.facet} onChange={e=>update({facet:e.target.value})}><option value="">すべて</option>{facets.map(f=><option key={f}>{f}</option>)}</select></Field>
            <Field label="検証状態"><select value={filters.state} onChange={e=>update({state:e.target.value})}><option value="">すべて</option>{Object.entries(evidenceStates).map(([id,name])=><option value={id} key={id}>{name}</option>)}</select></Field>
            <Field label="成熟度・段階"><select value={filters.maturity} onChange={e=>update({maturity:e.target.value})}><option value="">すべて</option>{[...new Set(catalog.cards.map(row=>row.maturity))].sort().map(x=><option key={x}>{x}</option>)}</select></Field>
            <Field label="原典の取得状態"><select value={filters.access} onChange={e=>update({access:e.target.value})}><option value="">すべて</option>{Object.entries(accessLabels).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></Field>
            <Field label="自分の興味"><select value={filters.interest} onChange={e=>update({interest:e.target.value})}><option value="">すべて</option>{[...interests,'未評価'].map(v=><option key={v}>{v}</option>)}</select></Field>
            <label className="check-field"><input type="checkbox" checked={filters.unread} onChange={e=>update({unread:e.target.checked})}/> 未閲覧だけ</label>
          </div>}
          <div className="results-head" aria-live="polite"><span><strong>{found.length}</strong> / {catalog.cards.length} 件 {filters.facet && <span className="facet-label">· {filters.facet}</span>}</span>
            {(filterCount>0||filters.query)&&<button className="plain-button" onClick={()=>filter(emptyFilters)}>条件を解除</button>}
            {view==='map'&&!filters.facet&&<span>数値はカタログ内件数</span>}
          </div>
          {view==='map'&&!filters.facet&&facetBase.length>0&&<>
            <div className="field-map" aria-label="分類別の地図">
              {featuredGroups.filter(group=>group.cards.length).map((group,i)=>{
                const total=catalog.cards.filter(card=>card.facet===group.name).length
                const seen=group.cards.filter(card=>personal.seen[card.id]).length
                const rated=group.cards.filter(card=>personal.notes[card.id]?.interest).length
                return <button key={group.name} className={'map-tile '+tint[i%tint.length]} data-weight={i===0&&group.cards.length>2?'large':'normal'}
                  onClick={()=>{update({facet:group.name});setView('list')}}>
                  <div className="map-art"><Diagram visual={group.cards[0].visual==='flow'? mapVisual[i%mapVisual.length] : group.cards[0].visual} compact/></div>
                  <div className="map-tile-label"><strong>{group.name}</strong><span>{group.cards.length} 件 · 閲覧 {seen}/{total} · 評価 {rated}/{total}</span></div><ArrowRight size={17}/>
                </button>
              })}
            </div>
            {facetGroups.length>6&&<button className="button ghost map-more" onClick={()=>setAllFacets(!allFacets)}>{allFacets?'主要な分類に戻す':`全 ${facetGroups.length} 分類を表示`}</button>}
          </>}
          {!found.length?<Empty title="この条件に一致する項目がありません"><button className="button secondary" onClick={()=>filter(emptyFilters)}>すべて表示</button></Empty>:
            (view==='list'||!!filters.facet)&&<ul className="record-list">
              {found.slice(0,limit).map(card=><li key={card.id}><button className="record-button" data-journey={card.id} onClick={()=>navigate('atlas',card.id)}>
                <span className={'record-icon tone-'+card.visual}>{card.scope==='research'?<Atom size={20}/>:card.scope==='industry'?<Boxes size={20}/>:<Globe2 size={20}/>}</span>
                <span className="record-text"><strong>{card.title}</strong><small>{card.original!==card.title?card.original+' · ':''}{card.facet}</small></span>
                <span className="row-state">{personal.seen[card.id]?'閲覧済み':'未閲覧'}</span><ChevronRight size={16}/>
              </button></li>)}
            </ul>}
          {(view==='list'||!!filters.facet)&&limit<found.length&&<button className="button secondary map-more" onClick={()=>setLimit(limit+30)}>さらに表示（残り {found.length-limit} 件）</button>}
        </div>
        <aside className="atlas-aside">
          <div className="panel field-note">
            <div className="eyebrow"><Focus size={15}/> 観測の入口</div>
            <h3>見えないものを、<br/>どう測る？</h3>
            <p>極地・火山・軌道。異なる方法で、現地でしか確かめられない変化を追う。</p>
            {[startCard,'codex/step-6-expansion/ex-03','codex/step-6-closure-orbit/cl-orbital-seed'].map((id,i)=>{
              const card=catalog.cards.find(row=>row.id===id)
              return card&&<button key={id} className="field-note-link" data-journey={id} onClick={()=>navigate('atlas',id)}>
                <span className={'tiny-index '+tint[i]}>{['極域','火山','軌道'][i]}</span><span>{card.title}</span><ArrowRight size={16}/>
              </button>
            })}
          </div>
          <button className="side-link panel" onClick={()=>navigate('worlds')}><Sparkles size={22}/><span><strong>未来の世界を訪ねる</strong><small>観測の先にある風景</small></span><ArrowRight size={18}/></button>
        </aside>
      </div>
    </section>
  </div>
}

type DetailProps = {
  card: Card; catalog: Catalog; detail?: Detail; error: string; retry:()=>void; personal: Personal;
  onBack:()=>void; onCard:(id:string)=>void; onWorld:(id:string)=>void; add:()=>void; save:()=>void; note:(value: Note)=>void;
}
export function AtlasDetail({card,catalog,detail,error,retry,personal,onBack,onCard,onWorld,add,save,note}:DetailProps) {
  const [showAi,setShowAi]=useState(false)
  const [showUser,setShowUser]=useState(false)
  const [graph,setGraph]=useState(false)
  const [selectedSource,setSelectedSource]=useState('')
  const [showAll,setShowAll]=useState(false)
  const sourceSection=useRef<HTMLElement>(null)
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
  function locateSource(id:string) {setShowAll(true);setSelectedSource(id);sourceSection.current?.scrollIntoView({block:'start'});sourceSection.current?.focus({preventScroll:true})}
  return <div className="inner detail-page">
    <Back onClick={onBack}>調査地図へ</Back>
    <header className="detail-head">
      <div className="eyebrow"><Compass size={16}/> {scopes[card.scope]||'未分類'} <span> / </span> {card.facet}</div>
      <h1 tabIndex={-1} data-route-focus style={{viewTransitionName:'selected-title'}}>{card.title}</h1>
      {card.original!==card.title&&<p className="original-title">{card.original}</p>}
      <div className="badges"><Badge tone="mint">{evidenceStates[card.state]||'不明'}</Badge><Badge>{card.maturity}</Badge><Badge>{detail?.origin || '調査カード'}</Badge></div>
    </header>
    <div className="detail-grid">
      <div>
        {error?<Empty title={error}><button className="button secondary" onClick={retry}>再読み込み</button></Empty>:
          !detail?<div className="loading-panel stage-loading" role="status">調査カードを読み込み中</div>:
          <VisualStage key={card.id} visual={card.visual} scenes={detailScenes(card.visual,detail)} reduce={personal.reduce}/>}
        {detail&&<section className="panel evidence" ref={sourceSection} tabIndex={-1} aria-labelledby="sources-title">
          <div className="section-head"><div className="eyebrow"><BookOpen size={16}/> EVIDENCE</div><h2 id="sources-title">根拠と原典</h2></div>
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
          {sources.length?<ul className="sources-list">{visible.map(source=><li key={source.id} className={source.id===selectedSource?'source-active':''}>
            <LinkOut href={source.url}>{source.title}</LinkOut>
            <div><span>{accessLabels[source.access]||source.access}</span>{source.published&&<span>{source.published}</span>}{source.checked&&<span>確認日 {source.checked}</span>}</div>
            {source.limits&&<small>{source.limits}</small>}
            {selectedSource===source.id&&detail.claims.flatMap(claim=>claim.evidence).filter(item=>item.sourceId===source.id&&item.locator).map((item,i)=><small key={i}>{item.relation} · {item.locator}</small>)}
          </li>)}</ul>:<p className="muted">紐づく出典の記録はありません。</p>}
          {sources.length>6&&<button className="button secondary" onClick={()=>setShowAll(!showAll)}>{showAll?'出典を折りたたむ':`全 ${sources.length} 件の原典を表示`}</button>}
          {detail.coverage&&<details className="coverage"><summary>調査記録</summary><p>{detail.coverage.status} · {detail.coverage.searched} · {detail.coverage.region}</p><p>{detail.coverage.limits}</p></details>}
        </section>}
      </div>
      <aside className="detail-aside">
        <div className="panel panel-padding card-actions">
          <div className="action-pair"><button className="button primary" onClick={add}><Plus size={18}/> LABに追加</button><Save saved={personal.saved.includes(card.id)} toggle={save}/></div>
          <Evaluation compact note={personal.notes[card.id]} onChange={note}/>
          {detail?.change&&<><h3>ここからできること</h3><p>{detail.change}</p></>}{detail?.limit&&<><h3>分かっている範囲</h3><p>{detail.limit}</p></>}
          {detail&&sources.length>0&&<button className="plain-button" onClick={()=>locateSource(sources[0].id)}><BookOpen size={16}/> 原典 {sources.length} 件を見る</button>}
        </div>
        <section className="panel panel-padding connections">
          <h3>関係をたどる</h3>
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
          {links.length===0&&<p className="muted">記録された関係はありません。</p>}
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
            <button key={world.id} className="side-link panel" data-journey={world.id} onClick={()=>onWorld(world.id)}><Globe2 size={21}/><span><strong>{world.title}</strong><small>WORLDS で訪ねる</small></span><ArrowRight size={16}/></button>)}
        </section>
      </aside>
    </div>
  </div>
}
