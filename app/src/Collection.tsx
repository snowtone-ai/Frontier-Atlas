import { useState } from 'react'
import { ArrowRight, Bookmark, Clock3, Download, FlaskConical, Globe2, Import, Library, Search, Trash2 } from 'lucide-react'
import type { Card, Catalog, Note, Personal, World } from './model.ts'
import { emptyNote, formatDate, originLabels, searchMatch, worldRef } from './model.ts'
import { Badge, Empty, Evaluation, Field, markDialogTrigger, Sheet } from './ui.tsx'
import { backup, exportFile } from './storage.ts'

type Props = {
  catalog:Catalog; worlds:World[]; personal:Personal; openRef:(ref:string)=>void; selectBoard:(id:string)=>void;
  note:(id:string,note:Note)=>void; unsave:(id:string)=>void; restore:()=>void; importCatalog:()=>void; erase:()=>void; initialTab?:'saved'|'compare';
}
type Row = { id:string; title:string; group:string; seen:number; note:Note; saved:boolean; type:'atlas'|'world'|'missing' }
const tabs = { saved:'保存', history:'履歴', compare:'比較・傾向', creations:'ボード・構想' }
export function Collection({catalog,worlds,personal,openRef,selectBoard,note,unsave,restore,importCatalog,erase,initialTab='saved'}:Props) {
  const [tab,setTab]=useState<keyof typeof tabs>(initialTab)
  const [query,setQuery]=useState('')
  const [sort,setSort]=useState('recent')
  const [compare,setCompare]=useState<string[]>([])
  const [edit,setEdit]=useState<Row|null>(null)
  const cardMap=new Map<string,Card>(catalog.cards.map(card=>[card.id,card]))
  const worldMap=new Map(worlds.map(world=>[worldRef(world.id),world]))
  const resolve=(id:string):Row=>{
    const card=cardMap.get(id)
    const world=worldMap.get(id)
    return {id,title:card?.title||world?.title||'元情報が見つからない',group:card?.facet||(world&&originLabels[world.origin])||'未分類',
      seen:personal.seen[id]||0,note:personal.notes[id]||emptyNote,saved:personal.saved.includes(id),
      type:card?'atlas':world?'world':'missing'}
  }
  const refs = [...new Set([...personal.saved, ...Object.keys(personal.seen), ...Object.keys(personal.notes)])]
  const entries=refs.map(resolve).filter(row=>searchMatch(query,[row.title,row.group,row.note.reason,row.note.memo,...row.note.tags]))
  const filtered=entries.filter(row=>tab==='saved'?row.saved:tab==='history'?row.seen:row.seen||row.saved||row.note.interest||row.note.intent)
  filtered.sort((a,b)=>sort==='name'?a.title.localeCompare(b.title,'ja'):sort==='interest'?(a.note.interest?(a.note.interest==='S'?'0':a.note.interest):'Z').localeCompare(b.note.interest?(b.note.interest==='S'?'0':b.note.interest):'Z'):b.seen-a.seen)
  const groups=Object.entries(catalog.cards.reduce<Record<string,Card[]>>((output,card)=>{
    output[card.facet]??=[];output[card.facet].push(card);return output},Object.create(null))
  ).sort((a,b)=>(b[1]?.length||0)-(a[1]?.length||0))
  const rated=refs.map(resolve).filter(row=>row.note.interest||row.note.intent)
  const seenCount=catalog.cards.filter(card=>personal.seen[card.id]).length
  const ratedCount=catalog.cards.filter(card=>personal.notes[card.id]?.interest||personal.notes[card.id]?.intent).length
  const common=Object.entries(rated.reduce<Record<string,number>>((counts,row)=>{counts[row.group]=(counts[row.group]||0)+1;return counts},{}))
    .sort((a,b)=>b[1]-a[1]).filter(([,count])=>count>1)
  function notesMarkdown() {
    const headings=refs.map(resolve).filter(row=>row.note.interest||row.note.intent||row.note.reason||row.note.memo||row.note.tags.length).map(row=>
      '## '+row.title+'\n- 面白さ '+(row.note.interest||'未評価')+'\n- 実現意欲 '+(row.note.intent||'未評価')+'\n- 理由 '+row.note.reason+'\n- メモ '+row.note.memo+'\n- タグ '+row.note.tags.join('、')+'\n')
    const creations=personal.worlds.map(world=>'## '+world.title+'\n'+world.description+'\n\n役割 '+world.role+'\n\n根拠 '+world.evidence+'\n\n未確認 '+world.uncertainty+'\n')
    exportFile('frontier-atlas-notes.md','# 評価と構想\n\n'+[...headings,...creations].join('\n'),true)
  }
  return <div className="inner collection-page">
    <div className="section-head page-heading split">
      <div><div className="eyebrow"><Library size={17}/> COLLECTION</div><h1 tabIndex={-1} data-route-focus>私の航海記録</h1><p>惹かれたものを残し、いくつかの世界を並べて考える。</p></div>
      <button className="button primary" onClick={()=>exportFile('frontier-atlas-backup.json',backup(personal))}><Download size={17}/>バックアップ</button>
    </div>
    <div className="collection-stats panel">
      <div><Bookmark size={19}/><span><b>{personal.saved.length}</b><small>保存した項目</small></span></div>
      <div><Clock3 size={19}/><span><b>{seenCount}<sub> / {catalog.cards.length}</sub></b><small>閲覧した調査項目</small></span></div>
      <div><Globe2 size={19}/><span><b>{ratedCount}<sub> / {catalog.cards.length}</sub></b><small>評価した調査項目</small></span></div>
      <div><FlaskConical size={19}/><span><b>{personal.worlds.length}</b><small>自分の端末の構想</small></span></div>
    </div>
    <div className="collection-layout">
      <section className="panel collection-card">
        <div className="segmented collection-tabs" role="group" aria-label="コレクション表示">
          {Object.entries(tabs).map(([id,title])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id as keyof typeof tabs)}>{title}</button>)}
        </div>
        <div className="collection-filter">
          <label className="search-input"><Search size={17}/><input aria-label="記録・タグを検索" value={query} onChange={e=>setQuery(e.target.value)} placeholder="記録・タグを検索"/></label>
          {tab!=='creations'&&<select aria-label="記録の並べ替え" value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">最近の閲覧順</option><option value="name">名前順</option><option value="interest">面白さ順</option></select>}
        </div>
        {tab==='creations'?<div className="collection-rows">
          <h2>ボード</h2>
          {personal.boards.filter(board=>searchMatch(query,[board.title,...board.nodes.map(row=>row.title)])).map(board=><button className="record-button" key={board.id} onClick={()=>selectBoard(board.id)}>
            <FlaskConical size={18}/><span className="record-text"><strong>{board.title}</strong><small>{board.nodes.length} ノード · {board.edges.length} 関係</small></span><ArrowRight size={15}/>
          </button>)}
          <h2>端末内の世界</h2>
          {personal.worlds.filter(world=>searchMatch(query,[world.title,world.description])).map(world=><button className="record-button" key={world.id} onClick={()=>openRef(worldRef(world.id))}><Globe2 size={18}/>
            <span className="record-text"><strong>{world.title}</strong><small>{originLabels[world.origin]}</small></span><ArrowRight size={15}/></button>)}
          {!personal.worlds.length&&<p className="muted">LABまたはWORLDSで世界を保存すると、ここに表示されます。</p>}
        </div>:<>
          {tab==='compare'&&<div className="comparison">
            <h2>選んだ2〜3件を比較</h2>
            {!compare.length&&<p className="muted">下の記録から比較したいものを選びます。</p>}
            <div className="compare-cards">{compare.map(id=>{const row=resolve(id);return <div className="panel panel-padding" key={id}>
              <strong>{row.title}</strong><p>面白さ {row.note.interest||'未評価'}<br/>実現意欲 {row.note.intent||'未評価'}</p><p>{row.note.reason||'理由は未記入'}</p>
              <button className="plain-button" onClick={()=>setCompare(compare.filter(item=>item!==id))}>比較から外す</button>
            </div>})}</div>
          </div>}
          {!filtered.length&&<Empty title={tab==='saved'?'まだ保存した項目はありません':'表示する記録がありません'}><p>ATLASやWORLDSで項目を開くと履歴が残ります。</p></Empty>}
          <ul className="saved-list">{filtered.map(row=><li key={row.id}>
            <div className="saved-title">
              {row.type==='missing'?<strong>{row.title}</strong>:<button className="text-button" onClick={()=>openRef(row.id)}>{row.title}<ArrowRight size={16}/></button>}
              <small>{row.group}{row.seen?' · '+formatDate(row.seen):''}</small>
              {!!row.note.tags.length&&<div className="badges">{row.note.tags.map(tag=><Badge key={tag}>{tag}</Badge>)}</div>}
            </div>
            <div className="entry-controls">
              {row.note.interest&&<Badge tone="mint">{row.note.interest}</Badge>}
              {row.note.intent&&<Badge>{row.note.intent}</Badge>}
              {tab==='compare'&&<button className="button secondary" aria-pressed={compare.includes(row.id)} disabled={!compare.includes(row.id)&&compare.length>=3}
                onClick={()=>setCompare(compare.includes(row.id)?compare.filter(id=>id!==row.id):[...compare,row.id])}>比較</button>}
              <button className="button ghost" onClick={()=>{markDialogTrigger();setEdit(row)}}>評価・メモ</button>
              {row.saved&&<button className="icon-button" aria-label={row.title+'の保存を外す'} onClick={()=>unsave(row.id)}><Bookmark size={16} fill="currentColor"/></button>}
            </div>
          </li>)}</ul>
          {tab==='compare'&&<div className="comparison trends">
            <h2>分類ごとの傾向</h2>
            <p className="muted">閲覧・評価した調査項目数 / カタログ内の分類件数</p>
            {groups.map(([label,cards=[]])=>{
              const seen=cards.filter(row=>personal.seen[row.id]).length
              const evaluated=cards.filter(row=>personal.notes[row.id]?.interest||personal.notes[row.id]?.intent).length
              return <div className="trend-row" key={label}><span>{label}</span><div className="meter"><span style={{width:100*seen/cards.length+'%'}}/></div><small>閲覧 {seen}/{cards.length} · 評価 {evaluated}/{cards.length}</small></div>
            })}
            <p className="muted">評価 {rated.length} 件の共通分類　{common.length?common.map(([label,count])=>label+'（'+count+'/'+rated.length+'）').join('、'):'同じ分類に2件以上の評価はありません。'}</p>
          </div>}
        </>}
      </section>
      <aside className="panel panel-padding personal-settings">
        <div className="eyebrow"><Library size={16}/> データ管理</div>
        <h2>この端末の記録</h2>
        <p>記録はこのブラウザに保存されます。別の端末へ移るときやブラウザのデータを削除する前に、JSONを保存できます。</p>
        <div className="stack">
          <button className="button secondary" onClick={restore}><Import size={17}/>バックアップを復元</button>
          <button className="button secondary" onClick={notesMarkdown}><Download size={17}/>評価・構想をMarkdownで書き出す</button>
          <button className="button ghost" onClick={importCatalog}><Import size={16}/>調査カタログの管理</button>
          <button className="button ghost danger" onClick={erase}><Trash2 size={16}/>個人記録をすべて消去</button>
        </div>
      </aside>
    </div>
    {edit&&<Sheet title={edit.title} description="評価・メモを入力すると、この端末に保存します。" close={()=>setEdit(null)}>
      <Evaluation note={personal.notes[edit.id]} onChange={value=>note(edit.id,value)}/>
      <button className="button primary" onClick={()=>setEdit(null)}>完了</button>
    </Sheet>}
  </div>
}
