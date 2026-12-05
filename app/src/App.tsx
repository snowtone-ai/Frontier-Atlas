import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowDownToLine, ArrowRight, Check, Compass, FlaskConical, Globe2, Import, Library, LoaderCircle, Search, Settings2 } from 'lucide-react'
import { Atlas, AtlasDetail } from './Atlas.tsx'
import { WorldDetail, WorldEditor, Worlds } from './Worlds.tsx'
import { Collection } from './Collection.tsx'
import { Back, Badge, Empty, Field, LinkOut, markDialogTrigger, Sheet } from './ui.tsx'
import { addNode, applyBoardEdit, emptyFilters, emptyNote, fresh, makeBoard, mergeCatalogs, newId, readRoute, rel, searchMatch, userWorldId, worldRef } from './model.ts'
import type { Board, Catalog, Detail, Note, Personal, Route, Space, Source, World } from './model.ts'
import { importBackup, importBoard, importCreation, initialState, readJson, readStored, updatePersonal, validateCatalog, writeStored } from './storage.ts'
import { publicDetails } from './public-index.ts'
import { installAtlas, useInstallAvailable } from './pwa.ts'

const Lab=lazy(()=>import('./Lab.tsx'))
const spaces = [
  { id:'atlas', label:'ATLAS', help:'調査を読む', Icon:Compass },
  { id:'lab', label:'LAB', help:'材料をつなぐ', Icon:FlaskConical },
  { id:'worlds', label:'WORLDS', help:'未来を考える', Icon:Globe2 },
  { id:'collection', label:'COLLECTION', help:'記録を見る', Icon:Library },
] as const
type Modal = 'search'|'settings'|'catalog'|'restore'|'board'|'ai'|'erase'
type BoardEdit = { before:Board; after:Board }
type Input = { kind:'catalog'; catalog:Catalog } | {kind:'restore'; personal:Personal} | {kind:'board'; board:Board} | {kind:'ai'; world:World}
type StoredCatalog=Catalog & { privateIndex?: { remainingSources:Source[]; coverage:object[] } }
const loadPublic = async () => {
  const response=await fetch('/data/catalog.json')
  if(!response.ok) throw new Error('公開カタログを読み込めません。')
  return validateCatalog(await response.json())
}
const messageOf = (error:unknown) => error instanceof Error?error.message:'処理が失敗しました。'
const compareCount = (first:object,second:object) => Object.keys(first).filter(key=>Object.hasOwn(second,key)).length

export default function App() {
  const [base,setBase]=useState<Catalog>()
  const [local,setLocal]=useState<StoredCatalog>()
  const [personal,setPersonal]=useState<Personal>()
  const [loadError,setLoadError]=useState('')
  const [writeError,setWriteError]=useState('')
  const [loadAttempt,setLoadAttempt]=useState(0)
  useEffect(()=>{
    let active=true
    setLoadError('')
    void Promise.allSettled([loadPublic(),initialState(),readStored<StoredCatalog>('catalog')]).then(([publicResult,personalResult,localResult])=>{
      if(!active)return
      if(publicResult.status==='rejected'){setLoadError(messageOf(publicResult.reason));return}
      setBase(publicResult.value)
      if(localResult.status==='fulfilled'&&localResult.value){
        try {validateCatalog(localResult.value);setLocal(localResult.value)} catch(error){setWriteError(messageOf(error))}
      }
      if(personalResult.status==='fulfilled') setPersonal(personalResult.value)
      else {setPersonal(fresh());setWriteError('この端末の保存データを読み込めません。保全のため自動保存を停止しています。')}
    })
    return ()=>{active=false}
  },[loadAttempt])
  if(loadError) return <main className="boot"><Empty title={loadError} error><button className="button primary" onClick={()=>setLoadAttempt(loadAttempt+1)}>再読み込み</button></Empty></main>
  if(!base||!personal) return <main className="boot" role="status"><LoaderCircle className="spinner" size={26}/><span className="sr-only">カタログを読み込み中</span></main>
  return <Workspace base={base} initial={personal} initialLocal={local} blockedSave={writeError}/>
}

function Workspace({base,initial,initialLocal,blockedSave}: {base:Catalog;initial:Personal;initialLocal?:StoredCatalog;blockedSave:string}) {
  const canInstall=useInstallAvailable()
  const [local,setLocal]=useState(initialLocal)
  const [personal,setPersonal]=useState(initial)
  const state=useRef(initial)
  const pendingWrites=useRef(0)
  const editSequence=useRef(0)
  const writeFailed=useRef(false)
  const [route,setRoute]=useState<Route>(()=>readRoute(location.hash)||initial.route)
  const currentRoute=useRef(route)
  const [modal,setModal]=useState<Modal>()
  const [worldDraft,setWorldDraft]=useState<World>()
  const [pending,setPending]=useState<Input>()
  const [inputError,setInputError]=useState('')
  const [working,setWorking]=useState(false)
  const [toast,setToast]=useState<{text:string;action?:()=>void;label?:string}>()
  const [storageError,setStorageError]=useState(blockedSave)
  const [query,setQuery]=useState('')
  const [evidenceQuery,setEvidenceQuery]=useState('')
  const [detail,setDetail]=useState<Detail>()
  const [detailError,setDetailError]=useState('')
  const [retry,setRetry]=useState(0)
  const cache=useRef(new Map<string,Promise<Detail|undefined>>())
  const transition=useRef<ViewTransition | undefined>(undefined)
  const lastFocus=useRef<Record<string,string>>({})
  const historyRef=useRef(new Map<string,{undo:BoardEdit[];redo:BoardEdit[]}>())
  const catalogue=useMemo(()=>mergeCatalogs(base,local),[base,local])
  const worlds=useMemo(()=>[...catalogue.worlds,...personal.worlds],[catalogue.worlds,personal.worlds])
  const board=personal.boards.find(item=>item.id===personal.boardId)||personal.boards[0]
  const selectedCard=route.space==='atlas'&&route.id?catalogue.cards.find(item=>item.id===route.id):undefined
  const selectedWorld=route.space==='worlds'&&route.id?worlds.find(item=>item.id===route.id):undefined
  const thread=historyRef.current.get(board.id)
  const isReduced=()=>state.current.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches
  function notify(text:string,action?:()=>void,label?:string) {setToast({text,action,label})}
  useEffect(()=>{
    if(!toast)return
    const timer=setTimeout(()=>setToast(undefined),toast.action?7000:3700)
    return ()=>clearTimeout(timer)
  },[toast])
  function showPersonal(value:Personal) {
    state.current=value
    setPersonal(value)
  }
  function refreshRecords(value:Personal) {
    const {scroll,filters,route,boardId}=state.current
    const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
    const boards=value.boards.map(next=>{
      const previous=state.current.boards.find(item=>item.id===next.id)
      if(!previous)return next
      if(same(previous,next))return previous
      return {...next,nodes:same(previous.nodes,next.nodes)?previous.nodes:next.nodes,
        edges:same(previous.edges,next.edges)?previous.edges:next.edges}
    })
    showPersonal({...value,scroll,filters,route,boards,boardId:boards.some(item=>item.id===boardId)?boardId:value.boardId})
  }
  function change(transform:(old:Personal)=>Personal) {
    const previous=state.current
    showPersonal(transform(previous))
    if(blockedSave||writeFailed.current)return
    editSequence.current++
    pendingWrites.current++
    void updatePersonal(previous,transform).then(value=>{
      pendingWrites.current--
      if(!pendingWrites.current&&!writeFailed.current)refreshRecords(value)
    },()=>{
      pendingWrites.current--
      writeFailed.current=true
      setStorageError('端末内に保存できませんでした。バックアップで現在の記録を保全できます。')
    })
  }
  useEffect(()=>{
    if(blockedSave)return
    let active=true
    const sync=()=>{
      const sequence=editSequence.current
      if(pendingWrites.current||writeFailed.current)return
      void readStored<Personal>('personal').then(value=>{
        if(active&&value&&sequence===editSequence.current)refreshRecords(value)
      },()=>{})
    }
    window.addEventListener('focus',sync)
    return ()=>{active=false;window.removeEventListener('focus',sync)}
  },[blockedSave])
  function rememberView(next:Route) {
    const previous=currentRoute.current
    const target=rel(previous)
    const ref=document.activeElement instanceof HTMLElement?document.activeElement.closest<HTMLElement>('[data-journey]')?.dataset.journey:undefined
    if(ref) lastFocus.current[target]=ref
    const seenId=next.id&&(next.space==='atlas'?next.id:next.space==='worlds'?worldRef(next.id):undefined)
    const position=window.scrollY
    const visited=Date.now()
    change(old=>({...old,route:next,scroll:{...old.scroll,[target]:position},seen:seenId?{...old.seen,[seenId]:visited}:old.seen}))
  }
  function setNext(next:Route,animate:boolean) {
    if(rel(next)===rel(currentRoute.current))return
    const previous=currentRoute.current
    rememberView(next)
    currentRoute.current=next
    transition.current?.skipTransition()
    if(!animate||!previous.id&&!next.id||isReduced()||matchMedia('(max-width: 760px), (pointer: coarse)').matches||!document.startViewTransition) {
      flushSync(()=>setRoute(next))
      return
    }
    const labels:HTMLElement[]=[]
    function markShared(key:string,activeOnly=false) {
      const target=Array.from(document.querySelectorAll<HTMLElement>('[data-journey]'))
        .find(el=>el.dataset.journey===key&&(!activeOnly||el===document.activeElement)&&el.getBoundingClientRect().width>0)
      const label=target?.querySelector<HTMLElement>('strong,h2')||target
      if(label){label.style.viewTransitionName='selected-title';labels.push(label)}
    }
    if(!previous.id&&next.id)markShared(next.id,true)
    const current=document.startViewTransition(()=>{
      if(rel(next)!==rel(currentRoute.current))return
      flushSync(()=>setRoute(next))
      if(previous.id&&!next.id)markShared(previous.id)
    })
    transition.current=current
    void current.ready.catch(()=>{})
    void current.updateCallbackDone.catch(()=>{})
    void current.finished.catch(()=>{}).finally(()=>{
      labels.forEach(label=>{label.style.viewTransitionName=''})
      if(transition.current===current)transition.current=undefined
    })
  }
  function navigate(space:Space,id?:string,animate=true) {
    const next={space,id}
    if(rel(next)===rel(currentRoute.current))return
    history.pushState({atlas:true,parent:rel(currentRoute.current)},'','#'+rel(next))
    setNext(next,animate)
  }
  useLayoutEffect(()=>{
    const key=rel(route)
    const anchor=lastFocus.current[key]
    const target=anchor?Array.from(document.querySelectorAll<HTMLElement>('[data-journey]')).find(item=>item.dataset.journey===anchor&&item.getBoundingClientRect().width>0):undefined
    const heading=document.querySelector<HTMLElement>('[data-route-focus]')
    const position=state.current.scroll[key]||0
    window.scrollTo({top:position,behavior:'instant'})
    if(target)target.focus({preventScroll:true})
    else heading?.focus({preventScroll:true})
  },[route])
  useEffect(()=>{
    if(!location.hash) history.replaceState({atlas:true},'','#'+rel(currentRoute.current))
    const onPop=()=>{const next=readRoute(location.hash)||{space:'atlas'};setNext(next,true)}
    window.addEventListener('popstate',onPop)
    window.addEventListener('hashchange',onPop)
    const saveScroll=()=> {
      const target=rel(currentRoute.current)
      const position=window.scrollY
      change(old=>({...old,scroll:{...old.scroll,[target]:position}}))
    }
    const seenId=route.id&&(route.space==='atlas'?route.id:route.space==='worlds'?worldRef(route.id):undefined)
    if(seenId)change(old=>({...old,route,seen:{...old.seen,[seenId]:Date.now()}}))
    let debounce=0
    const onScroll=()=>{window.clearTimeout(debounce);debounce=window.setTimeout(saveScroll,160)}
    window.addEventListener('scroll',onScroll,{passive:true})
    return ()=>{window.removeEventListener('popstate',onPop);window.removeEventListener('hashchange',onPop);window.removeEventListener('scroll',onScroll);window.clearTimeout(debounce)}
  // Routing listeners refer to refs so they stay active across spaces.
  },[])
  useEffect(()=>{
    const keyboard=(event:KeyboardEvent)=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
        event.preventDefault()
        open('search')
      }
    }
    window.addEventListener('keydown',keyboard)
    return ()=>window.removeEventListener('keydown',keyboard)
  },[])
  function getDetail(id:string):Promise<Detail|undefined> {
    if(local?.details&&Object.hasOwn(local.details,id)) return Promise.resolve(local.details[id])
    if(!Object.hasOwn(publicDetails,id))return Promise.resolve(undefined)
    const found=cache.current.get(id)
    if(found)return found
    const request=fetch(publicDetails[id]).then(response=>{
      if(!response.ok)throw new Error('調査カードを読み込めません。')
      return response.json() as Promise<Detail>
    }).catch(error=>{cache.current.delete(id);throw error})
    cache.current.set(id,request)
    return request
  }
  useEffect(()=>{
    let active=true
    setDetail(undefined);setDetailError('')
    if(selectedCard)void getDetail(selectedCard.id).then(value=>{
      if(active){setDetail(value);if(!value)setDetailError('この項目の詳細はありません。')}
    },error=>{if(active)setDetailError(messageOf(error))})
    return ()=>{active=false}
  },[selectedCard?.id,local,retry])
  function back(space:Space){
    if(history.state?.parent)history.back()
    else navigate(space)
  }
  function openRef(ref:string) {
    if(ref.startsWith('world:'))navigate('worlds',ref.slice(6))
    else navigate('atlas',ref)
  }
  function open(next:Modal) {
    markDialogTrigger();setPending(undefined);setInputError('');setQuery('');setEvidenceQuery('');setModal(next)
  }
  function close() {if(!working){setModal(undefined);setPending(undefined);setInputError('')}}
  function saveNote(id:string,changes:Partial<Note>) {
    change(old=>({...old,notes:{...old.notes,[id]:{...(old.notes[id]??emptyNote),...changes}}}))
  }
  function toggleSaved(id:string) {
    const has=state.current.saved.includes(id)
    change(old=>({...old,saved:has?old.saved.filter(ref=>ref!==id):[...new Set([...old.saved,id])]}))
    notify(has?'保存を外しました。':'コレクションに保存しました。')
  }
  function saveBoard(next:Board,record=true,before=board) {
    if(before.id!==next.id||JSON.stringify(before)===JSON.stringify(next))return
    if(record) {
      const entry=historyRef.current.get(next.id)||{undo:[],redo:[]}
      entry.undo=[...entry.undo.slice(-79),{before,after:next}];entry.redo=[]
      historyRef.current.set(next.id,entry)
    }
    change(old=>({...old,boards:old.boards.map(row=>row.id===next.id?applyBoardEdit(row,before,next):row)}))
  }
  function selectBoard(id:string) {change(old=>old.boards.some(item=>item.id===id)?{...old,boardId:id}:old);navigate('lab')}
  function appendBoard(next:Board) {change(old=>({...old,boards:[...old.boards,next],boardId:next.id}))}
  function moveHistory(which:'undo'|'redo') {
    const entry=historyRef.current.get(board.id)
    const edit=entry?.[which].pop()
    if(!entry||!edit)return
    entry[which==='undo'?'redo':'undo'].push(edit)
    const [before,next]=which==='undo'?[edit.after,edit.before]:[edit.before,edit.after]
    saveBoard({...next,viewport:before.viewport},false,before)
  }
  function bring(ref:string,title:string,members?:string[]) {
    const next=addNode(board,ref,title)
    const enriched=members?.reduce((current,id)=>{
      const card=catalogue.cards.find(item=>item.id===id)
      return card?addNode(current,card.id,card.title):current
    },next)||next
    saveBoard(enriched)
    notify(enriched===board?'すでにボードにあります。':'「'+board.title+'」に追加しました。',()=>navigate('lab'),'LABを開く')
  }
  function draft(source?:Board) {
    markDialogTrigger()
    setWorldDraft({id:userWorldId(),title:source?.title==='最初のボード'?'':source?.title||'',origin:'user',description:'',
      evidence:source?.nodes.filter(node=>node.memo).map(node=>node.title+' · '+node.memo).join('\n')||'',uncertainty:'',role:'',visual:'flow',
      members:source?.nodes.map(node=>node.ref).filter(id=>catalogue.cards.some(row=>row.id===id))||[],anchors:[],scenes:[],boardId:source?.id})
  }
  function saveWorld(value:World) {
    change(old=>({...old,worlds:[...old.worlds.filter(row=>row.id!==value.id),value],saved:[...new Set([...old.saved,worldRef(value.id)])]}))
    setWorldDraft(undefined);navigate('worlds',value.id);notify('世界を保存しました。')
  }
  async function prepare(file:File) {
    setInputError('');setPending(undefined);setWorking(true)
    try {
      const value=await readJson(file)
      if(modal==='catalog'){
        const parsed=validateCatalog(value)
        if(!parsed.details)throw new Error('端末で読むための詳細データが含まれていません。')
        setPending({kind:'catalog',catalog:parsed})
      } else if(modal==='restore')setPending({kind:'restore',personal:importBackup(value)})
      else if(modal==='board')setPending({kind:'board',board:importBoard(value)})
      else if(modal==='ai') {
        const parsed=importCreation(value)
        if(parsed.origin!=='ai')throw new Error('出所がAIの構想ファイルを選んでください。')
        setPending({kind:'ai',world:{...parsed,id:userWorldId()}})
      }
    } catch(error){setInputError(messageOf(error))}
    finally{setWorking(false)}
  }
  async function apply() {
    if(!pending||working)return
    setWorking(true);setInputError('')
    try {
      if(pending.kind==='catalog'){
        await writeStored('catalog',pending.catalog)
        setLocal(pending.catalog)
        notify('端末内にカタログを読み込みました。')
      } else if(pending.kind==='board'){
        const item=pending.board
        const copy={...item,id:newId(),title:item.title+' のコピー'}
        change(old=>{
          const board=old.boards.some(row=>row.id===item.id)?copy:item
          return {...old,boards:[...old.boards,board],boardId:board.id}
        })
        navigate('lab')
        notify('ボードを読み込みました。')
      } else if(pending.kind==='restore'){
        if(blockedSave)throw new Error('端末の保存機能が利用できません。')
        editSequence.current++
        await writeStored('personal',pending.personal)
        writeFailed.current=false
        setStorageError('')
        historyRef.current.clear()
        showPersonal(pending.personal)
        navigate(pending.personal.route.space,pending.personal.route.id,false)
        notify('バックアップを復元しました。')
      } else setWorldDraft(pending.world)
      setModal(undefined);setPending(undefined)
    }catch(error){setInputError(messageOf(error))}
    finally{setWorking(false)}
  }
  const commandMatches=query.trim()?[
    ...catalogue.cards.filter(item=>searchMatch(query,[item.title,item.original,item.facet,...item.tags])).map(item=>({title:item.title,ref:item.id,sub:item.facet})),
    ...worlds.filter(item=>searchMatch(query,[item.title,item.description])).map(item=>({title:item.title,ref:worldRef(item.id),sub:'WORLDS'}))
  ]:[]
  function searchAll() {
    change(old=>({...old,filters:{...emptyFilters,query}}))
    sessionStorage.setItem('atlas-view','list')
    setModal(undefined)
    navigate('atlas',undefined,false)
    requestAnimationFrame(()=>{const target=document.getElementById('exploration');target?.scrollIntoView({block:'start'});target?.focus({preventScroll:true})})
  }
  const currentTitle=selectedCard?.title||selectedWorld?.title
  return <div className="app" data-reduce={personal.reduce}>
    <a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>メインコンテンツへ</a>
    <header className="topbar"><div className="topbar-inner">
      <button className="wordmark" onClick={()=>{navigate('atlas');if(route.space==='atlas'&&!route.id)window.scrollTo(0,0)}} aria-label="Frontier Atlas ホーム">
        <img src="/icons/atlas-launcher-192.png" width="36" height="36" alt=""/><span>Frontier Atlas</span>
      </button>
      <nav aria-label="メインナビゲーション" className="main-nav">
        {spaces.map(({id,label,help,Icon})=><button key={id} onClick={()=>navigate(id)} aria-current={route.space===id?'page':undefined} title={help}>
          <i className="nav-indicator"><Icon size={18} aria-hidden="true"/></i><span className="nav-copy"><span>{help}</span><small>{label}</small></span>
        </button>)}
      </nav>
      <div className="header-tools">
        {canInstall&&<button className="icon-button install-button" aria-label="アプリをインストール" title="アプリをインストール"
          onClick={()=>void installAtlas().catch(()=>notify('Chrome のメニューからインストールできます。'))}><ArrowDownToLine size={19}/></button>}
        <button className="global-search" onClick={()=>open('search')} aria-label="すべて検索"><Search size={17}/><span>検索</span><kbd>Ctrl K</kbd></button>
        <button className="icon-button settings-button" aria-label="設定" title="設定" onClick={()=>open('settings')}><Settings2 size={19}/></button>
      </div>
    </div></header>
    {storageError&&<div className="storage-error" role="alert">{storageError}</div>}
    <main id="main-content" tabIndex={-1} className={currentTitle?'has-detail':''}>
      {route.space==='atlas'&&(route.id?selectedCard?
        <AtlasDetail key={selectedCard.id} card={selectedCard} catalog={{...catalogue,worlds}} detail={detail?.cardId===selectedCard.id?detail:undefined}
          error={detailError} retry={()=>setRetry(retry+1)} personal={personal} onCard={id=>navigate('atlas',id)} onWorld={id=>navigate('worlds',id)}
          onBack={()=>back('atlas')} add={()=>bring(selectedCard.id,selectedCard.title)} save={()=>toggleSaved(selectedCard.id)} note={value=>saveNote(selectedCard.id,value)}/>
        :<div className="inner"><Back onClick={()=>back('atlas')}/><Empty title="元情報が見つかりません"><button className="button secondary" onClick={()=>open('catalog')}>調査カタログを管理</button></Empty></div>
        :<Atlas catalog={catalogue} personal={personal} local={!!local} navigate={navigate} filter={filters=>change(old=>({...old,filters}))} importCatalog={()=>open('catalog')} notify={notify}/>)}
      {route.space==='lab'&&<Suspense fallback={<div className="inner loading-panel" role="status"><LoaderCircle className="spinner" size={23}/><span className="sr-only">LABを読み込み中</span></div>}>
        <Lab key={board.id} catalog={catalogue} personal={personal} board={board} worldList={worlds} canUndo={!!thread?.undo.length} canRedo={!!thread?.redo.length}
          selectBoard={selectBoard} newBoard={()=>{appendBoard(makeBoard('新しいボード'));notify('ボードを作成しました。')}}
          duplicateBoard={()=>{appendBoard({...board,id:newId(),title:board.title+' のコピー'});notify('ボードを複製しました。')}}
          saveBoard={saveBoard} undo={()=>moveHistory('undo')} redo={()=>moveHistory('redo')} openRef={openRef}
          importBoard={()=>open('board')} editWorld={draft} createAI={()=>open('ai')} detail={getDetail} notify={notify}/>
      </Suspense>}
      {route.space==='worlds'&&(route.id?selectedWorld?
        <WorldDetail key={selectedWorld.id} world={selectedWorld} worlds={worlds} cards={catalogue.cards} personal={personal} back={()=>back('worlds')}
          onCard={id=>navigate('atlas',id)} onWorld={id=>navigate('worlds',id)} save={()=>toggleSaved(worldRef(selectedWorld.id))}
          note={value=>saveNote(worldRef(selectedWorld.id),value)} add={()=>bring(worldRef(selectedWorld.id),selectedWorld.title,selectedWorld.members)}
          edit={()=>{markDialogTrigger();setWorldDraft(selectedWorld)}} compare={()=>navigate('collection','compare')}/>
        :<div className="inner"><Back onClick={()=>back('worlds')}/><Empty title="元の世界が見つかりません"><button className="button secondary" onClick={()=>open('catalog')}>調査カタログを管理</button></Empty></div>
        :<Worlds worlds={worlds} personal={personal} onWorld={id=>navigate('worlds',id)} create={()=>draft()} compare={()=>navigate('collection','compare')}/>)}
      {route.space==='collection'&&<Collection key={route.id||'saved'} catalog={catalogue} worlds={worlds} personal={personal} openRef={openRef} selectBoard={selectBoard}
        note={saveNote} unsave={toggleSaved} explore={()=>navigate('atlas')} restore={()=>open('restore')} importCatalog={()=>open('catalog')} erase={()=>open('erase')} initialTab={route.id==='compare'?'compare':'saved'}/>}
    </main>
    {toast&&<div className="toast"><span className="toast-message" role="status"><Check size={17} aria-hidden="true"/>{toast.text}</span>{toast.action&&<button className="plain-button" onClick={()=>{toast.action?.();setToast(undefined)}}>{toast.label} <ArrowRight size={15}/></button>}</div>}
    {worldDraft&&<WorldEditor key={worldDraft.id} world={worldDraft} close={()=>setWorldDraft(undefined)} save={saveWorld} cards={catalogue.cards}/>}
    {modal==='search'&&<Sheet title="すべて検索" description="調査カードと世界から、名前・原語・テーマを探す。" close={close}>
      <form onSubmit={e=>{e.preventDefault();if(query.trim())searchAll()}}><Field label="検索語"><input autoFocus value={query} onChange={e=>setQuery(e.target.value)} placeholder="例：Icefin、火山、配電"/></Field>
      <button className="button secondary" disabled={!query.trim()}>ATLASの検索結果を見る</button></form>
      {query.trim()&&!commandMatches.length&&<Empty title="一致する項目がありません"/>}
      <ul className="command-results">{commandMatches.slice(0,18).map(item=><li key={item.ref}><button className="record-button" onClick={()=>{close();openRef(item.ref)}}><span className="record-text"><strong>{item.title}</strong><small>{item.sub}</small></span><ArrowRight size={16}/></button></li>)}</ul>
    </Sheet>}
    {modal==='settings'&&<Sheet title="設定" description="表示とこのブラウザのデータを管理する。" close={close}>
      <label className="check-field motion-setting"><input type="checkbox" checked={personal.reduce} onChange={e=>{const reduce=e.target.checked;change(old=>({...old,reduce}))}}/> 動きを減らす</label>
      <button className="button secondary" onClick={()=>open('catalog')}><Import size={16}/>調査カタログの管理</button>
    </Sheet>}
    {modal==='erase'&&<Sheet title="個人記録をすべて消去" description="評価、保存、閲覧履歴、ボード、構想をこのブラウザから削除します。" close={close}>
      <div className="dialog-actions"><button className="button secondary" onClick={close}>キャンセル</button>
        <button className="button danger-solid" onClick={()=>{const next=fresh();historyRef.current.clear();change(()=>next);close();notify('個人記録を消去しました。')}}>個人記録を消去する</button></div>
    </Sheet>}
    {(modal==='catalog'||modal==='restore'||modal==='board'||modal==='ai')&&<Sheet title={{catalog:'調査カタログの管理',restore:'バックアップを復元',board:'ボードを読み込む',ai:'AIの構想を取り込む'}[modal]}
      description={{catalog:'公開原典の抜粋に、端末内で調査内容を追加できます。',restore:'復元すると、このブラウザの個人記録をバックアップの内容で置き換えます。',board:'書き出したボードJSONを追加します。',ai:'ChatGPTなどの返答から、指定形式のJSONを保存して選択します。'}[modal]} close={close}>
      {modal==='catalog'&&<div className="import-info"><Badge tone="mint">{local?local.snapshot:'公開原典の抜粋'}</Badge>
        <p>{local?`調査 ${local.counts?.cards||local.cards.length} 件 · 旧索引 ${local.counts?.legacy||0} 件 · 出典行 ${local.counts?.sources||0} 件`:'同梱の書き下ろし解説は17件です。ローカルで生成したSTEP 6のJSONを選べます。'}</p>
        {local?.privateIndex&&Array.isArray(local.privateIndex.remainingSources)&&<details className="coverage"><summary>カードに対応しない出典の索引</summary>
          <Field label="出典索引を検索"><input value={evidenceQuery} onChange={e=>setEvidenceQuery(e.target.value)}/></Field>
          <ul className="sources-list">{local.privateIndex.remainingSources.filter(source=>typeof source.title==='string'&&searchMatch(evidenceQuery,[source.title])).slice(0,20)
            .map(source=><li key={source.id}><LinkOut href={source.url}>{source.title}</LinkOut></li>)}</ul>
          <small>{local.privateIndex.remainingSources.length}行 · 先頭20件まで表示</small>
        </details>}
      </div>}
      <Field label="JSONファイル"><input type="file" accept="application/json,.json" disabled={working} onChange={e=>{const file=e.target.files?.[0];if(file)void prepare(file);e.target.value=''}}/></Field>
      {inputError&&<p className="form-error" role="alert">{inputError}</p>}
      {pending&&<div className="import-preview" aria-live="polite">
        {pending.kind==='catalog'&&<p>{pending.catalog.cards.length} 項目・{pending.catalog.worlds.length} 世界。{local?'現在の端末内カタログを置き換え、同じIDへの記録を引き継ぎます。':''}</p>}
        {pending.kind==='restore'&&<p>保存 {pending.personal.saved.length} 件、ボード {pending.personal.boards.length} 件。現在の評価と重複するID {compareCount(state.current.notes,pending.personal.notes)} 件。現在の個人記録を置き換えます。</p>}
        {pending.kind==='board'&&<p>{pending.board.title} · {pending.board.nodes.length} ノード。{personal.boards.some(row=>row.id===pending.board.id)?'同じIDのボードがあるため、複製として追加します。':''}</p>}
        {pending.kind==='ai'&&<p>{pending.world.title} · AIによる合成。内容を確認してから保存します。</p>}
        <button className="button primary" disabled={working} onClick={()=>void apply()}>{pending.kind==='restore'?'復元する':pending.kind==='ai'?'内容を確認':'読み込む'}</button>
      </div>}
      {working&&<p role="status">ファイルを処理中</p>}
    </Sheet>}
  </div>
}
